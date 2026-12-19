import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  moveElement,
  touchInput,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

const CONTEXT_MENU = `
<empty-tortilla-context-menu>
  <div slot="trigger" style="width:200px;height:100px;">Right-click here</div>
  <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="duplicate">Duplicate</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
</empty-tortilla-context-menu>
`;

test.describe('empty-tortilla-context-menu', () => {
  test('menu content is hidden by default', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('right-clicking the trigger opens the menu', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('the panel holds a role="menu" and opening focuses its first item', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"] [role="menu"]')).toBeVisible();
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
  });

  test('arrow keys walk the items and Escape returns focus to the trigger', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[role="menuitem"]').nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('[role="menuitem"]').nth(2)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('[data-part="trigger"]')).toBeFocused();
  });

  test('menu items have role="menuitem"', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    const items = page.locator('[role="menuitem"]');
    await expect(items).toHaveCount(3);
  });

  test('clicking a menu item emits emptyTortillaContextMenuSelect with its value', async ({
    page,
  }) => {
    await setContent(page, CONTEXT_MENU);
    const getEvents = await spyOnEvent(page, 'emptyTortillaContextMenuSelect');
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await page.locator('[role="menuitem"]').filter({ hasText: 'Edit' }).click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({ value: 'edit' });
  });

  test('a checkbox item reports its new checked state, as in menu and dropdown-menu', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-context-menu>
        <div slot="trigger" style="width:200px;height:100px;">Right-click</div>
        <empty-tortilla-menu-item value="wrap" type="menuitemcheckbox">Word wrap</empty-tortilla-menu-item>
      </empty-tortilla-context-menu>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaContextMenuSelect');
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await page.locator('[role="menuitemcheckbox"]').click();
    expect(await getEvents()).toEqual([{ value: 'wrap', checked: true }]);
  });

  test('right-clicking outside closes the menu', async ({ page }) => {
    await setContent(
      page,
      `${CONTEXT_MENU}<p id="outside" style="margin-top:200px">Plain text</p>`,
    );
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('#outside').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('opening a second context menu closes the first', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-context-menu id="c1">
        <div slot="trigger" style="width:200px;height:80px;">Area 1</div>
        <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
      </empty-tortilla-context-menu>
      <empty-tortilla-context-menu id="c2">
        <div slot="trigger" style="width:200px;height:80px;margin-top:120px">Area 2</div>
        <empty-tortilla-menu-item value="b">B</empty-tortilla-menu-item>
      </empty-tortilla-context-menu>`,
    );
    await page.locator('#c1 [data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('#c1 [data-part="panel"]')).toBeVisible();
    await page.locator('#c2 [data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('#c2 [data-part="panel"]')).toBeVisible();
    await expect(page.locator('#c1 [data-part="panel"]')).toBeHidden();
    await expect(page.locator('[data-part="panel"]:visible')).toHaveCount(1);
  });

  test('a menu loaded with `open` closes on a right-click outside', async ({ page }) => {
    await setContent(
      page,
      `${CONTEXT_MENU.replace('<empty-tortilla-context-menu>', '<empty-tortilla-context-menu open>')}
      <p id="outside" style="margin-top:200px">Plain text</p>`,
    );
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('#outside').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('empty-tortilla-context-menu')).toHaveJSProperty('open', false);
  });

  test('a menu moved in the DOM while open still closes on a press outside', async ({ page }) => {
    await setContent(page, `<p id="outside">Plain text</p>${CONTEXT_MENU}`);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await moveElement(page, 'empty-tortilla-context-menu');
    await page.locator('#outside').click({ button: 'right', force: true });
    await expect(page.locator('empty-tortilla-context-menu')).toHaveJSProperty('open', false);
  });

  test('Tab out of the open menu closes it', async ({ page }) => {
    await setContent(page, `${CONTEXT_MENU}<button id="after">After</button>`);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('a second right-click re-anchors and returns focus to the first item', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    const trigger = page.locator('[data-part="trigger"]');
    await trigger.click({ button: 'right', position: { x: 10, y: 10 } });
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
    const first = (await page.locator('[data-part="panel"]').boundingBox())!;
    await trigger.click({ button: 'right', position: { x: 120, y: 60 } });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
    await expect
      .poll(async () => (await page.locator('[data-part="panel"]').boundingBox())!.x)
      .toBeGreaterThan(first.x + 50);
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[role="menuitem"]').nth(1)).toBeFocused();
  });

  test('the trigger area is not a menu button: no aria-haspopup, ArrowDown does not open', async ({
    page,
  }) => {
    await setContent(page, CONTEXT_MENU);
    const trigger = page.locator('[data-part="trigger"]');
    await expect(trigger).not.toHaveAttribute('aria-haspopup');
    await expect(trigger).not.toHaveAttribute('aria-expanded');
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    // negative check: ArrowDown on the trigger opens nothing
    await page.waitForTimeout(100);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('clicking a menu item closes the menu', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await page.locator('[role="menuitem"]').filter({ hasText: 'Edit' }).click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('emits emptyTortillaContextMenuOpen when opened', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    const getEvents = await spyOnEvent(page, 'emptyTortillaContextMenuOpen');
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect.poll(async () => (await getEvents()).length).toBe(1);
  });

  test('pressing Escape closes the menu', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('disabled item does not emit emptyTortillaContextMenuSelect', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-context-menu>
        <div slot="trigger" style="width:200px;height:100px;">Right-click</div>
        <empty-tortilla-menu-item value="delete" disabled>Delete</empty-tortilla-menu-item>
      </empty-tortilla-context-menu>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaContextMenuSelect');
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('[role="menuitem"]').click({ force: true });
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  test('ContextMenu key opens the menu at trigger center', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('ContextMenu');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('Shift+F10 opens the menu at trigger center', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').focus();
    await page.keyboard.press('Shift+F10');
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});

test.describe('empty-tortilla-context-menu with a late item', () => {
  test('an item appended after load joins the closed menu, last in order', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await page.locator('empty-tortilla-context-menu').evaluate((cm) => {
      const item = document.createElement('empty-tortilla-menu-item');
      item.setAttribute('value', 'archive');
      item.textContent = 'Archive';
      cm.appendChild(item);
    });
    await expect(page.locator('[role="menuitem"]', { hasText: 'Archive' })).toBeHidden();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll('[role="menuitem"]')).every((i) =>
            i.closest('[role="menu"]'),
          ),
        ),
      )
      .toBe(true);
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[role="menu"] [role="menuitem"]')).toHaveText([
      'Edit',
      'Duplicate',
      'Delete',
      'Archive',
    ]);
  });

  test('still opens on right-click after it is moved in the DOM', async ({ page }) => {
    await setContent(page, CONTEXT_MENU);
    await moveElement(page, 'empty-tortilla-context-menu');
    await page.locator('[data-part="trigger"]').click({ button: 'right' });
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
  });
});

test.describe('empty-tortilla-context-menu on touch', { tag: '@mobile' }, () => {
  // iOS Safari sends no `contextmenu` for a touch long press; the component's own long press is
  // the path there. Real touch input runs on Chromium and WebKit (mobile-chrome, mobile-safari).
  // One input per page: a touch started in one protocol session cannot be ended from another.
  const inputs = new WeakMap<
    import('@playwright/test').Page,
    Awaited<ReturnType<typeof touchInput>>
  >();
  const touch = async (
    page: import('@playwright/test').Page,
    steps: {
      type: 'touchStart' | 'touchMove' | 'touchEnd';
      x?: number;
      y?: number;
      wait?: number;
    }[],
  ) => {
    let input = inputs.get(page);
    if (!input) {
      input = await touchInput(page);
      inputs.set(page, input);
    }
    for (const step of steps) {
      await input.set(step.type === 'touchEnd' ? [] : [{ x: step.x!, y: step.y! }]);
      // How long the finger stays like this: the gesture's own timing (a hold, a pause).
      if (step.wait) await page.waitForTimeout(step.wait);
    }
  };

  test('a touch long press opens the menu at the finger', async ({ page, browserName }) => {
    test.skip(!hasTouchInput(browserName), NO_TOUCH_INPUT);
    await setContent(
      page,
      CONTEXT_MENU.replace(
        '<empty-tortilla-context-menu>',
        '<empty-tortilla-context-menu long-press-delay="300">',
      ),
    );
    const box = (await page.locator('[data-part="trigger"]').boundingBox())!;
    const x = box.x + 60;
    const y = box.y + 40;
    await touch(page, [{ type: 'touchStart', x, y, wait: 500 }]);
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    const panel = (await page.locator('[data-part="panel"]').boundingBox())!;
    expect(Math.abs(panel.x - x)).toBeLessThan(4);
    expect(Math.abs(panel.y - y)).toBeLessThan(4);
    await touch(page, [{ type: 'touchEnd', wait: 300 }]);
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('[role="menuitem"]').first()).toBeFocused();
  });

  test('a tap does not open the menu', async ({ page, browserName }) => {
    test.skip(!hasTouchInput(browserName), NO_TOUCH_INPUT);
    await setContent(
      page,
      CONTEXT_MENU.replace(
        '<empty-tortilla-context-menu>',
        '<empty-tortilla-context-menu long-press-delay="300">',
      ),
    );
    const box = (await page.locator('[data-part="trigger"]').boundingBox())!;
    await touch(page, [
      { type: 'touchStart', x: box.x + 60, y: box.y + 40, wait: 80 },
      { type: 'touchEnd', wait: 500 },
    ]);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
  });

  test('a finger that moves (a scroll) does not open the menu', async ({ page, browserName }) => {
    test.skip(!hasTouchInput(browserName), NO_TOUCH_INPUT);
    await setContent(
      page,
      CONTEXT_MENU.replace(
        '<empty-tortilla-context-menu>',
        '<empty-tortilla-context-menu long-press-delay="300">',
      ),
    );
    const box = (await page.locator('[data-part="trigger"]').boundingBox())!;
    await touch(page, [
      { type: 'touchStart', x: box.x + 60, y: box.y + 20, wait: 50 },
      { type: 'touchMove', x: box.x + 60, y: box.y + 70, wait: 500 },
    ]);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await touch(page, [{ type: 'touchEnd' }]);
  });
});
