import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  moveElement,
  touchDrag,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
} from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';
import { dispatchKey } from '../../../e2e-keys';

const BASIC = `
<empty-tortilla-navigation-menu aria-label="Main navigation">
  <empty-tortilla-navigation-menu-item value="products">
    <span slot="trigger">Products</span>
    <div slot="content">
      <a href="#cameras">Cameras</a>
      <a href="#lenses">Lenses</a>
    </div>
  </empty-tortilla-navigation-menu-item>
  <empty-tortilla-navigation-menu-item value="docs">
    <span slot="trigger">Docs</span>
    <div slot="content">
      <a href="#getting-started">Getting started</a>
      <a href="#api">API reference</a>
    </div>
  </empty-tortilla-navigation-menu-item>
  <empty-tortilla-navigation-menu-item value="about">
    <span slot="trigger">About</span>
    <div slot="content"><p>About us</p></div>
  </empty-tortilla-navigation-menu-item>
</empty-tortilla-navigation-menu>
`;

const VERTICAL = `
<empty-tortilla-navigation-menu aria-label="Sidebar" orientation="vertical">
  <empty-tortilla-navigation-menu-item value="getting-started">
    <span slot="trigger">Getting started</span>
    <div slot="content"><a href="#install">Installation</a></div>
  </empty-tortilla-navigation-menu-item>
  <empty-tortilla-navigation-menu-item value="components">
    <span slot="trigger">Components</span>
    <div slot="content"><a href="#button">Button</a></div>
  </empty-tortilla-navigation-menu-item>
</empty-tortilla-navigation-menu>
`;

const WITH_DISABLED = `
<empty-tortilla-navigation-menu aria-label="Nav">
  <empty-tortilla-navigation-menu-item value="active">
    <span slot="trigger">Active</span>
    <div slot="content">Active content</div>
  </empty-tortilla-navigation-menu-item>
  <empty-tortilla-navigation-menu-item value="disabled" disabled>
    <span slot="trigger">Disabled</span>
    <div slot="content">Disabled content</div>
  </empty-tortilla-navigation-menu-item>
  <empty-tortilla-navigation-menu-item value="another">
    <span slot="trigger">Another</span>
    <div slot="content">Another content</div>
  </empty-tortilla-navigation-menu-item>
</empty-tortilla-navigation-menu>
`;

test.describe('empty-tortilla-navigation-menu', () => {
  // ── Rendering ──────────────────────────────────────────────────────────────

  test('renders nav landmark with aria-label', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator('nav[data-empty-tortilla-component-name="navigation-menu"]'),
    ).toHaveAttribute('aria-label', 'Main navigation');
  });

  test('renders list container with role="list"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="list"]')).toHaveAttribute('role', 'list');
  });

  test('renders three trigger buttons', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('button[data-part="trigger"]')).toHaveCount(3);
  });

  test('all content panels are hidden on load', async ({ page }) => {
    await setContent(page, BASIC);
    const panels = page.locator('[data-part="content"]');
    const count = await panels.count();
    for (let i = 0; i < count; i++) {
      await expect(panels.nth(i)).toBeHidden();
    }
  });

  test('data-orientation="horizontal" by default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator('nav[data-empty-tortilla-component-name="navigation-menu"]'),
    ).toHaveAttribute('data-orientation', 'horizontal');
  });

  test('data-orientation="vertical" when set', async ({ page }) => {
    await setContent(page, VERTICAL);
    await expect(
      page.locator('nav[data-empty-tortilla-component-name="navigation-menu"]'),
    ).toHaveAttribute('data-orientation', 'vertical');
  });

  // ── Click open / close ─────────────────────────────────────────────────────

  test('clicking a trigger opens its submenu', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    await expect(page.locator('button[data-part="trigger"]').first()).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('clicking a trigger emits emptyTortillaNavigationMenuChange', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaNavigationMenuChange');
    await page.locator('button[data-part="trigger"]').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('products');
  });

  test('clicking the same trigger again closes its submenu', async ({ page }) => {
    await setContent(page, BASIC);
    const trigger = page.locator('button[data-part="trigger"]').first();
    await trigger.click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    await trigger.click();
    await expect(page.locator('[data-part="content"]').first()).toBeHidden();
  });

  test('clicking a second trigger closes first and opens second', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger"]');
    await triggers.nth(0).click();
    await expect(page.locator('[data-part="content"]').nth(0)).toBeVisible();
    await triggers.nth(1).click();
    await expect(page.locator('[data-part="content"]').nth(0)).toBeHidden();
    await expect(page.locator('[data-part="content"]').nth(1)).toBeVisible();
  });

  test('disabled trigger does not open', async ({ page }) => {
    await setContent(page, WITH_DISABLED);
    const disabledBtn = page.locator('button[data-part="trigger"]').nth(1);
    // Playwright refuses to click disabled buttons, so verify state directly
    await expect(disabledBtn).toBeDisabled();
    await expect(page.locator('[data-part="content"]').nth(1)).toBeHidden();
  });

  test('item has data-state="open" when open, "closed" when closed', async ({ page }) => {
    await setContent(page, BASIC);
    const items = page.locator('[data-empty-tortilla-component-name="navigation-menu-item"]');
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(items.first()).toHaveAttribute('data-state', 'open');
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(items.first()).toHaveAttribute('data-state', 'closed');
  });

  // ── Keyboard navigation ────────────────────────────────────────────────────

  test('ArrowRight moves focus to next trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('button[data-part="trigger"]').nth(1)).toBeFocused();
  });

  test('ArrowLeft moves focus to previous trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const second = page.locator('button[data-part="trigger"]').nth(1);
    await second.focus();
    await expect(second).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('button[data-part="trigger"]').nth(0)).toBeFocused();
  });

  test('ArrowRight wraps from last to first trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const last = page.locator('button[data-part="trigger"]').nth(2);
    await last.focus();
    await expect(last).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('button[data-part="trigger"]').nth(0)).toBeFocused();
  });

  test('ArrowLeft wraps from first to last trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('button[data-part="trigger"]').nth(2)).toBeFocused();
  });

  test('Home moves focus to first trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const last = page.locator('button[data-part="trigger"]').nth(2);
    await last.focus();
    await expect(last).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('button[data-part="trigger"]').nth(0)).toBeFocused();
  });

  test('End moves focus to last trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('button[data-part="trigger"]').nth(2)).toBeFocused();
  });

  test('Escape closes open submenu and returns focus to trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="content"]').first()).toBeHidden();
    await expect(first).toBeFocused();
  });

  test('ArrowDown moves focus into open content panel (horizontal)', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="content"] a').first()).toBeFocused();
  });

  test('vertical ArrowDown moves focus to next trigger', async ({ page }) => {
    await setContent(page, VERTICAL);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('button[data-part="trigger"]').nth(1)).toBeFocused();
  });

  test('vertical ArrowRight moves focus into open content panel', async ({ page }) => {
    await setContent(page, VERTICAL);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="content"] a').first()).toBeFocused();
  });

  test('disabled trigger is skipped by ArrowRight', async ({ page }) => {
    await setContent(page, WITH_DISABLED);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('button[data-part="trigger"]').nth(2)).toBeFocused();
  });

  test('click-locked submenu stays open when mouse leaves', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    // Move mouse completely outside the nav — locked submenu must stay open
    await page.mouse.move(0, 500);
    await page.waitForTimeout(200); // longer than the 100ms close grace period
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
  });

  test('clicking outside the nav closes a click-locked submenu', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    await page.mouse.click(0, 500); // outside the nav
    await expect(page.locator('[data-part="content"]').first()).toBeHidden();
  });

  // ── Hover ──────────────────────────────────────────────────────────────────

  test('hovering a trigger opens its submenu', async ({ page }) => {
    // delay-duration="0" removes the open delay so the submenu appears immediately on hover.
    // emptyTortillaNavigationMenuItemEnter is stopPropagation'd by the outer element, so we test behavior
    // (submenu visibility) rather than the internal event directly.
    await setContent(
      page,
      `<empty-tortilla-navigation-menu aria-label="Nav" delay-duration="0">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content"><a href="#cam">Cameras</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>`,
    );
    await page
      .locator('[data-empty-tortilla-component-name="navigation-menu-item"]')
      .first()
      .hover();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible({ timeout: 500 });
  });

  test('vertical: the pointer moving down the list opens nothing; a click opens, leaving keeps it', async ({
    page,
  }) => {
    await setContent(
      page,
      VERTICAL.replace('orientation="vertical"', 'orientation="vertical" delay-duration="0"'),
    );
    const items = page.locator('[data-empty-tortilla-component-name="navigation-menu-item"]');
    const content = page.locator('[data-part="content"]');
    const getChange = await spyOnEvent(page, 'emptyTortillaNavigationMenuChange');
    // Down the sidebar, over both triggers: a hover-open would open each section in turn and
    // push the trigger below out from under the pointer.
    for (const i of [0, 1]) {
      await items.nth(i).hover();
      await page.waitForTimeout(100);
    }
    await expect(content.first()).toBeHidden();
    await expect(content.nth(1)).toBeHidden();
    expect(await getChange()).toEqual([]);
    // A click opens a section, and the pointer moving on and out does not close it.
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(content.first()).toBeVisible();
    await items.nth(1).hover();
    await page.mouse.move(600, 500);
    await page.waitForTimeout(400);
    await expect(content.first()).toBeVisible();
    await expect(content.nth(1)).toBeHidden();
  });

  // ── Axe ───────────────────────────────────────────────────────────────────

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — item open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger"]').first().click();
    await expect(page.locator('[data-part="content"]').first()).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — vertical', async ({ page }) => {
    await setContent(page, VERTICAL);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ────────────────────────────────────────────────────────

  test('visual snapshot — default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator('nav[data-empty-tortilla-component-name="navigation-menu"]'),
    ).toHaveScreenshot();
  });

  test('visual snapshot — item open', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-navigation-menu aria-label="Nav" style="position:relative">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content" style="position:absolute;top:100%;left:0;background:#fff;border:1px solid #e5e7eb;padding:12px;min-width:160px;">
            <a href="#cameras" style="display:block;padding:4px 0;">Cameras</a>
            <a href="#lenses" style="display:block;padding:4px 0;">Lenses</a>
          </div>
        </empty-tortilla-navigation-menu-item>
        <empty-tortilla-navigation-menu-item value="docs">
          <span slot="trigger">Docs</span>
          <div slot="content"><a href="#">Guide</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>`,
    );
    await page.locator('button[data-part="trigger"]').first().click();
    // The content wrapper has zero layout height (slot child is position:absolute),
    // so toBeVisible() would fail. Check aria-expanded instead to confirm open state.
    await expect(page.locator('button[data-part="trigger"]').first()).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.locator('empty-tortilla-navigation-menu')).toHaveScreenshot();
  });

  test('the trigger follows aria-current as it moves between panels', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-navigation-menu aria-label="Nav">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content"><a id="lenses" href="#l" aria-current="page">Lenses</a></div>
        </empty-tortilla-navigation-menu-item>
        <empty-tortilla-navigation-menu-item value="docs">
          <span slot="trigger">Docs</span>
          <div slot="content"><a id="guide" href="#g">Guide</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>`,
    );
    const products = page.getByRole('button', { name: 'Products' });
    const docs = page.getByRole('button', { name: 'Docs' });
    await expect(products).toHaveAttribute('aria-current', 'true');
    await page.evaluate(() => {
      document.getElementById('lenses')!.removeAttribute('aria-current');
      document.getElementById('guide')!.setAttribute('aria-current', 'page');
    });
    await expect(docs).toHaveAttribute('aria-current', 'true');
    await expect(products).not.toHaveAttribute('aria-current');
  });
});

test.describe('empty-tortilla-navigation-menu with plain link items', () => {
  const MIXED = `
    <empty-tortilla-navigation-menu aria-label="Main">
      <empty-tortilla-navigation-menu-item value="products">
        <span slot="trigger">Products</span>
        <div slot="content"><a href="#c">Cameras</a></div>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="pricing">
        <a slot="trigger" href="#pricing">Pricing</a>
      </empty-tortilla-navigation-menu-item>
      <empty-tortilla-navigation-menu-item value="docs">
        <span slot="trigger">Docs</span>
        <div slot="content"><a href="#g">Guide</a></div>
      </empty-tortilla-navigation-menu-item>
    </empty-tortilla-navigation-menu>`;

  test('the arrows move through link items as well as expandable ones', async ({ page }) => {
    await setContent(page, MIXED);
    const products = page.getByRole('button', { name: 'Products' });
    const pricing = page.getByRole('link', { name: 'Pricing' });
    const docs = page.getByRole('button', { name: 'Docs' });
    await products.focus();
    await page.keyboard.press('ArrowRight');
    await expect(pricing).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(docs).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(pricing).toBeFocused();
    await page.keyboard.press('End');
    await expect(docs).toBeFocused();
    await page.keyboard.press('Home');
    await expect(products).toBeFocused();
  });
});

test.describe('empty-tortilla-navigation-menu after a DOM move', () => {
  test('aria-current still follows the links, and an outside press still closes', async ({
    page,
  }) => {
    await setContent(
      page,
      `<p id="outside">Outside</p>
      <empty-tortilla-navigation-menu aria-label="Nav">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content"><a id="lenses" href="#l">Lenses</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>`,
    );
    const products = page.getByRole('button', { name: 'Products' });
    await products.click();
    await expect(page.locator('[data-part="content"]')).toBeVisible();
    await moveElement(page, 'empty-tortilla-navigation-menu');
    await expect(page.locator('[data-part="content"]')).toBeVisible();
    await page.evaluate(() =>
      document.getElementById('lenses')!.setAttribute('aria-current', 'page'),
    );
    await expect(products).toHaveAttribute('aria-current', 'true');
    await page.locator('#outside').click();
    await expect(page.locator('[data-part="content"]')).toBeHidden();
  });
});

test.describe('empty-tortilla-navigation-menu dismissal and focus', () => {
  const openValue = (page: import('@playwright/test').Page) =>
    page.evaluate(
      () =>
        Array.from(document.querySelectorAll('empty-tortilla-navigation-menu-item'))
          .filter((i) => (i as HTMLElement & { open: boolean }).open)
          .map((i) => i.getAttribute('value'))[0] ?? null,
    );

  test('a keyboard-opened submenu closes when focus leaves the navigation', async ({ page }) => {
    await setContent(page, `${BASIC}<a id="after" href="#after">After the nav</a>`);
    const products = page.locator('button[data-part="trigger"]').first();
    await products.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => openValue(page)).toBe('products');
    await page.locator('#after').focus();
    await expect.poll(() => openValue(page)).toBe(null);
    await expect(page.locator('#after')).toBeFocused();
  });

  test('tabbing within the open submenu keeps it open', async ({ page }) => {
    await setContent(page, BASIC);
    const products = page.locator('button[data-part="trigger"]').first();
    await products.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('a[href="#cameras"]')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator('a[href="#cameras"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('a[href="#lenses"]')).toBeFocused();
    expect(await openValue(page)).toBe('products');
  });

  test('Escape dismisses a hover-opened submenu while focus is outside the nav, leaving focus there', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="out">Outside</button>
      <empty-tortilla-navigation-menu aria-label="Nav" delay-duration="0">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content"><a href="#cam">Cameras</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>`,
    );
    await page.locator('#out').focus();
    await page.locator('button[data-part="trigger"]').hover();
    await expect.poll(() => openValue(page)).toBe('products');
    await page.keyboard.press('Escape');
    await expect.poll(() => openValue(page)).toBe(null);
    await expect(page.locator('#out')).toBeFocused();
  });

  test('the pointer leaving a hover-opened panel does not close it while focus is inside', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-navigation-menu aria-label="Nav" delay-duration="0">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content"><a id="p1" href="#p1">P1</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>
      <div style="height: 300px"></div>`,
    );
    await page.locator('button[data-part="trigger"]').hover();
    await expect.poll(() => openValue(page)).toBe('products');
    // A hidden link cannot take focus: wait for the panel's render first.
    await expect(page.locator('#p1')).toBeVisible();
    await page.locator('#p1').focus();
    await expect(page.locator('#p1')).toBeFocused();
    await page.mouse.move(5, 400);
    // negative check: the pointer leaving does not close a menu that holds focus
    await page.waitForTimeout(400);
    expect(await openValue(page)).toBe('products');
    await expect(page.locator('#p1')).toBeFocused();
  });

  test('a panel held open by focus closes on a click on plain text outside', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-navigation-menu aria-label="Nav" delay-duration="0">
        <empty-tortilla-navigation-menu-item value="products">
          <span slot="trigger">Products</span>
          <div slot="content"><a id="p1" href="#p1">P1</a></div>
        </empty-tortilla-navigation-menu-item>
      </empty-tortilla-navigation-menu>
      <p id="outside" style="margin-top: 300px">Plain text</p>`,
    );
    await page.locator('button[data-part="trigger"]').hover();
    await expect.poll(() => openValue(page)).toBe('products');
    // A hidden link cannot take focus: wait for the panel's render first.
    await expect(page.locator('#p1')).toBeVisible();
    await page.locator('#p1').focus();
    await expect(page.locator('#p1')).toBeFocused();
    await page.mouse.move(5, 250);
    // negative check: the pointer leaving does not close a menu that holds focus
    await page.waitForTimeout(300);
    expect(await openValue(page)).toBe('products');
    await page.locator('#outside').click();
    await expect.poll(() => openValue(page)).toBe(null);
    await page.mouse.move(10, 260);
    // negative check: a menu closed by an outside click does not reopen on a hover-out
    await page.waitForTimeout(300);
    expect(await openValue(page)).toBe(null);
  });

  test('Alt/Ctrl/Meta + arrows, Home and End on a trigger are left to the browser', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    const first = page.locator('button[data-part="trigger"]').first();
    await first.focus();
    expect(await dispatchKey(first, { key: 'ArrowRight', altKey: true })).toBe(false);
    expect(await dispatchKey(first, { key: 'ArrowLeft', metaKey: true })).toBe(false);
    expect(await dispatchKey(first, { key: 'End', ctrlKey: true })).toBe(false);
    await expect(first).toBeFocused();
  });
});

test.describe('empty-tortilla-navigation-menu on touch', { tag: '@mobile' }, () => {
  test('a touch scroll that starts outside keeps the panel open; a tap outside closes it', async ({
    page,
    hasTouch,
    browserName,
  }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    test.skip(!hasTouch || !hasTouchInput(browserName), NO_TOUCH_INPUT);
    await setContent(
      page,
      `${BASIC}<div id="below" style="height: 2000px; padding-top: 200px">Page content</div>`,
    );
    await page.locator('button[data-part="trigger"]').first().tap();
    const openNow = () =>
      page.evaluate(
        () =>
          (
            document.querySelector(
              'empty-tortilla-navigation-menu-item[value="products"]',
            ) as HTMLElement & { open: boolean }
          ).open,
      );
    await expect.poll(openNow).toBe(true);
    const box = (await page.locator('#below').boundingBox())!;
    const x = box.x + 40;
    const y = Math.min(box.y + 300, 600);
    await touchDrag(page, { x, y }, { x, y: y - 8 * 30 }, { steps: 8 });
    // negative check: a scroll gesture over the panel leaves it open
    await page.waitForTimeout(200);
    expect(await openNow()).toBe(true);
    await page.locator('#below').tap({ position: { x: 20, y: 20 } });
    await expect.poll(openNow).toBe(false);
  });
});

test.describe('empty-tortilla-navigation-menu — the first painted frame (2026-11-22)', () => {
  const MARKUP = `<empty-tortilla-navigation-menu aria-label="Main" default-value="docs">
    <empty-tortilla-navigation-menu-item value="docs">
      <span slot="trigger">Docs</span><div slot="content"><a href="#guide">Guide</a></div>
    </empty-tortilla-navigation-menu-item>
    <empty-tortilla-navigation-menu-item value="blog">
      <span slot="trigger">Blog</span>
      <div slot="content"><a href="#post" aria-current="page">Post</a></div>
    </empty-tortilla-navigation-menu-item>
  </empty-tortilla-navigation-menu>`;

  test('a menu built inside an animation frame paints the open item and the current one at once', async ({
    page,
  }) => {
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${MARKUP}</div>`);
    const painted = await paintedFrames(page, MARKUP, () => {
      const roots = Array.from(
        document.querySelectorAll<HTMLElement>(
          '#host [data-empty-tortilla-component-name="navigation-menu-item"]',
        ),
      );
      if (
        !roots.length ||
        !roots.every((r) =>
          r.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }),
        )
      )
        return null;
      return roots.map((r) => ({
        state: r.getAttribute('data-state'),
        current: r.getAttribute('data-current') === 'true',
        ariaCurrent: r.querySelector('[data-part="trigger"]')?.getAttribute('aria-current') ?? null,
      }));
    });
    // The item used to find its current link after load: a frame without `data-current`.
    expect(statesOf(painted)).toEqual([
      [
        { state: 'open', current: false, ariaCurrent: null },
        { state: 'closed', current: true, ariaCurrent: 'true' },
      ],
    ]);
  });
});
