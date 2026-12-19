import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const ITEM_STYLES = `
  <style>
    empty-tortilla-tree { display: block; width: 260px; font-family: system-ui; font-size: 14px; }
    [data-part="item"] { display: flex; align-items: center; gap: 6px; padding: 4px 8px; border-radius: 6px; cursor: pointer; outline: none; color: #374151; }
    [data-part="item"]:focus-visible { box-shadow: 0 0 0 2px #6366f1; }
    [data-part="item"][data-state="selected"] { background: #ede9fe; color: #4f46e5; }
    [data-part="indicator"] { display: inline-flex; width: 16px; height: 16px; transition: transform .15s; }
    [data-part="indicator"][data-state="open"] { transform: rotate(90deg); }
    [data-part="label"] { flex: 1; }
    [data-part="children"] { padding-left: 20px; }
  </style>
`;

const BASIC = `
  ${ITEM_STYLES}
  <empty-tortilla-tree>
    <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="c" label="Gamma"></empty-tortilla-tree-item>
  </empty-tortilla-tree>
`;

const WITH_BRANCH = `
  ${ITEM_STYLES}
  <empty-tortilla-tree>
    <empty-tortilla-tree-item value="parent" label="Parent">
      <span slot="indicator">▶</span>
      <empty-tortilla-tree-item value="child1" label="Child 1"></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="child2" label="Child 2"></empty-tortilla-tree-item>
    </empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="leaf" label="Leaf"></empty-tortilla-tree-item>
  </empty-tortilla-tree>
`;

const WITH_DEFAULT_EXPANDED = `
  ${ITEM_STYLES}
  <empty-tortilla-tree default-expanded="parent">
    <empty-tortilla-tree-item value="parent" label="Parent">
      <span slot="indicator">▶</span>
      <empty-tortilla-tree-item value="child1" label="Child 1"></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="child2" label="Child 2"></empty-tortilla-tree-item>
    </empty-tortilla-tree-item>
    <empty-tortilla-tree-item value="leaf" label="Leaf"></empty-tortilla-tree-item>
  </empty-tortilla-tree>
`;

const CHART = `
  ${ITEM_STYLES}
  <empty-tortilla-tree orientation="horizontal" default-expanded="ceo">
    <empty-tortilla-tree-item value="ceo" label="CEO">
      <empty-tortilla-tree-item value="cto" label="CTO">
        <empty-tortilla-tree-item value="eng" label="Engineer"></empty-tortilla-tree-item>
      </empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="cfo" label="CFO"></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="coo" label="COO"></empty-tortilla-tree-item>
    </empty-tortilla-tree-item>
  </empty-tortilla-tree>
`;

test.describe('empty-tortilla-tree keyboard maps', () => {
  const row = (page: import('@playwright/test').Page, value: string) =>
    page.locator(`empty-tortilla-tree-item[value="${value}"] > * > [data-part="item"]`);

  test('vertical: the arrows only move — Right into an open branch, Left to the parent; Enter opens and closes', async ({
    page,
  }) => {
    await setContent(page, WITH_BRANCH);
    const parent = row(page, 'parent');
    await parent.focus();
    // A closed branch: Right does nothing — it is not the open key.
    await page.keyboard.press('ArrowRight');
    await expect(parent).toHaveAttribute('aria-expanded', 'false');
    await expect(parent).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(parent).toHaveAttribute('aria-expanded', 'true');
    await expect(parent).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(row(page, 'child1')).toBeFocused();
    // Left goes to the parent and leaves it open; a second Left has nowhere to go.
    await page.keyboard.press('ArrowLeft');
    await expect(parent).toBeFocused();
    await expect(parent).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(parent).toBeFocused();
    await expect(parent).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(parent).toHaveAttribute('aria-expanded', 'false');
  });

  test('horizontal: Left/Right walk siblings, Down steps in, Up steps out, Enter toggles', async ({
    page,
  }) => {
    await setContent(page, CHART);
    await expect(page.locator('[role="tree"]')).toHaveAttribute('aria-orientation', 'horizontal');
    await row(page, 'cto').focus();
    await page.keyboard.press('ArrowRight');
    await expect(row(page, 'cfo')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(row(page, 'coo')).toBeFocused();
    // The last sibling: no wrap.
    await page.keyboard.press('ArrowRight');
    await expect(row(page, 'coo')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(row(page, 'cto')).toBeFocused();
    // A closed branch: Down does nothing — Enter opens it, then Down steps in.
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 'cto')).toHaveAttribute('aria-expanded', 'false');
    await expect(row(page, 'cto')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(row(page, 'cto')).toHaveAttribute('aria-expanded', 'true');
    await expect(row(page, 'cto')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 'eng')).toBeFocused();
    // Up only moves: back to the manager, nothing closes.
    await page.keyboard.press('ArrowUp');
    await expect(row(page, 'cto')).toBeFocused();
    await expect(row(page, 'cto')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowUp');
    await expect(row(page, 'ceo')).toBeFocused();
    await expect(row(page, 'cto')).toHaveAttribute('aria-expanded', 'true');
    // Enter is the dedicated open/close, selection untouched.
    const changes = await spyOnEvent(page, 'emptyTortillaTreeChange');
    await page.keyboard.press('Enter');
    await expect(row(page, 'ceo')).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(row(page, 'ceo')).toHaveAttribute('aria-expanded', 'true');
    expect(await changes()).toEqual([]);
    await page.keyboard.press('Space');
    expect(await changes()).toEqual(['ceo']);
  });

  test('a row click and Enter both emit emptyTortillaTreeItemClick, bubbling to the tree', async ({
    page,
  }) => {
    await setContent(page, CHART);
    const clicks = await spyOnEvent(page, 'emptyTortillaTreeItemClick');
    await row(page, 'cfo').click();
    await row(page, 'cto').focus();
    await page.keyboard.press('Enter');
    expect(await clicks()).toEqual([
      { value: 'cfo', label: 'CFO', branch: false },
      { value: 'cto', label: 'CTO', branch: true },
    ]);
  });

  test('multiple: Shift+next extends, Shift+Space ranges from the anchor, Ctrl+A selects all', async ({
    page,
  }) => {
    await setContent(
      page,
      WITH_DEFAULT_EXPANDED.replace('<empty-tortilla-tree', '<empty-tortilla-tree multiple'),
    );
    const changes = await spyOnEvent(page, 'emptyTortillaTreeChange');
    await row(page, 'parent').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('Shift+ArrowDown');
    await expect(row(page, 'child1')).toBeFocused();
    await expect(row(page, 'child1')).toHaveAttribute('aria-selected', 'true');
    // The range follows focus: on to child2, then back — child2 drops out, nothing toggles.
    await page.keyboard.press('Shift+ArrowDown');
    await expect(row(page, 'child2')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Shift+ArrowUp');
    await expect(row(page, 'child2')).toHaveAttribute('aria-selected', 'false');
    await expect(row(page, 'child1')).toHaveAttribute('aria-selected', 'true');
    await expect(row(page, 'parent')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 'leaf')).toBeFocused();
    await page.keyboard.press('Shift+Space');
    await expect(row(page, 'child2')).toHaveAttribute('aria-selected', 'true');
    await expect(row(page, 'leaf')).toHaveAttribute('aria-selected', 'true');
    const all = await changes();
    expect(all[all.length - 1]).toEqual(['parent', 'child1', 'child2', 'leaf']);
    // Plain Space still toggles one; Ctrl+A brings everything back.
    await page.keyboard.press('Space');
    await expect(row(page, 'leaf')).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('Control+a');
    await expect(row(page, 'leaf')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Control+Shift+Home');
    await expect(row(page, 'parent')).toHaveAttribute('aria-selected', 'true');
    // Shift + in/out is plain movement, like the unshifted keys: no range, no close.
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(row(page, 'parent')).toBeFocused();
    await expect(row(page, 'parent')).toHaveAttribute('aria-expanded', 'true');
  });

  test('single-select: Shift+Space just selects the row, Ctrl+A is left to the browser', async ({
    page,
  }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    const changes = await spyOnEvent(page, 'emptyTortillaTreeChange');
    await row(page, 'child2').focus();
    await page.keyboard.press('Shift+Space');
    expect(await changes()).toEqual(['child2']);
    await page.keyboard.press('Control+a');
    await expect(row(page, 'child1')).toHaveAttribute('aria-selected', 'false');
  });

  test('Shift+Space does not select a disabled row, single or multiple', async ({ page }) => {
    for (const attrs of ['', ' multiple']) {
      await setContent(
        page,
        `${ITEM_STYLES}<empty-tortilla-tree${attrs}>
          <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="b" label="Beta" disabled></empty-tortilla-tree-item>
        </empty-tortilla-tree>`,
      );
      const changes = await spyOnEvent(page, 'emptyTortillaTreeChange');
      await row(page, 'b').focus();
      await page.keyboard.press('Shift+Space');
      expect(await changes()).toEqual([]);
      await expect(row(page, 'b')).toHaveAttribute('aria-selected', 'false');
    }
  });

  test('Alt and Meta + an arrow are the browser’s: focus stays, not cancelled', async ({
    page,
  }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    await row(page, 'child1').focus();
    for (const init of [
      { key: 'ArrowLeft', altKey: true },
      { key: 'ArrowLeft', metaKey: true },
      { key: 'Home', altKey: true },
      { key: 'ArrowDown', ctrlKey: true },
    ]) {
      const prevented = await row(page, 'child1').evaluate((el, i) => {
        const ev = new KeyboardEvent('keydown', { ...i, bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
        return ev.defaultPrevented;
      }, init);
      expect(prevented).toBe(false);
      await expect(row(page, 'child1')).toBeFocused();
    }
  });

  test('keys typed in a control slotted into a row stay with the control', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<empty-tortilla-tree>
        <empty-tortilla-tree-item value="a"><input slot="label" value="ab" /></empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="b"><button slot="label" id="act">Act</button></empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaTreeChange');
    const input = page.locator('input[slot="label"]');
    await input.focus();
    await page.keyboard.press('End');
    await page.keyboard.type('c d');
    await expect(input).toHaveValue('abc d');
    expect(await changes()).toEqual([]);
    await page.evaluate(() => {
      (window as any).__acts = 0;
      document.getElementById('act')!.addEventListener('click', () => (window as any).__acts++);
    });
    await page.locator('#act').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    // The nested button's own activation runs, once per key, and its click is not the row's.
    expect(await page.evaluate(() => (window as any).__acts)).toBe(2);
    await page.locator('#act').click();
    expect(await page.evaluate(() => (window as any).__acts)).toBe(3);
    expect(await changes()).toEqual([]);
    await expect(
      page.locator('empty-tortilla-tree-item[value="b"] [role="treeitem"]'),
    ).toHaveAttribute('aria-selected', 'false');
  });

  test('* opens every branch at the level', async ({ page }) => {
    await setContent(page, CHART);
    await row(page, 'cfo').focus();
    await page.keyboard.press('*');
    await expect(row(page, 'cto')).toHaveAttribute('aria-expanded', 'true');
    await expect(row(page, 'cfo')).toBeFocused();
  });

  test('typeahead: a character moves to the next visible match, cycling; a typed run builds one query; nothing is selected', async ({
    page,
  }) => {
    await setContent(
      page,
      `${ITEM_STYLES}
      <empty-tortilla-tree>
        <empty-tortilla-tree-item value="src" label="src">
          <empty-tortilla-tree-item value="styles" label="styles.css"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="scripts" label="scripts"></empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaTreeChange');
    await row(page, 'src').focus();
    // `styles.css` sits in a closed branch, so the next visible "s" is `scripts`.
    await page.keyboard.press('s');
    await expect(row(page, 'scripts')).toBeFocused();
    await page.keyboard.press('s');
    await expect(row(page, 'src')).toBeFocused();
    // Let the "ss" query lapse (500 ms) so "re" starts a new one.
    await page.waitForTimeout(600);
    await page.keyboard.type('re');
    await expect(row(page, 'readme')).toBeFocused();
    expect(await changes()).toEqual([]);
  });

  test('collapseAll moves focus from a hidden row to its top-level row; expandAll reopens', async ({
    page,
  }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    await row(page, 'child2').focus();
    await page.locator('empty-tortilla-tree').evaluate((el: any) => el.collapseAll());
    await expect(row(page, 'parent')).toHaveAttribute('aria-expanded', 'false');
    await expect(row(page, 'parent')).toBeFocused();
    await page.locator('empty-tortilla-tree').evaluate((el: any) => el.expandAll());
    await expect(row(page, 'parent')).toHaveAttribute('aria-expanded', 'true');
  });

  test('passes axe as a horizontal tree', async ({ page }) => {
    await setContent(page, CHART);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-tree', () => {
  // ── Rendering ─────────────────────────────────────────────────────────

  test('renders its outer element with role="tree"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[role="tree"]')).toBeVisible();
  });

  test('renders items with role="treeitem"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[role="treeitem"]')).toHaveCount(3);
  });

  test('branch item has aria-expanded="false" initially', async ({ page }) => {
    await setContent(page, WITH_BRANCH);
    await expect(
      page.locator(
        'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
      ),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  test('leaf item does not have aria-expanded', async ({ page }) => {
    await setContent(page, WITH_BRANCH);
    const leaf = page.locator('empty-tortilla-tree-item[value="leaf"] [data-part="item"]');
    await expect(leaf).not.toHaveAttribute('aria-expanded');
  });

  test('branch children are hidden initially', async ({ page }) => {
    await setContent(page, WITH_BRANCH);
    await expect(
      page.locator('empty-tortilla-tree-item[value="parent"] [data-part="children"]'),
    ).toBeHidden();
  });

  // ── defaultExpanded ───────────────────────────────────────────────────

  test('defaultExpanded expands specified items on load', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    await expect(
      page.locator(
        'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
      ),
    ).toHaveAttribute('aria-expanded', 'true');
  });

  test('children are visible when defaultExpanded includes parent', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    await expect(
      page.locator('empty-tortilla-tree-item[value="child1"] [data-part="item"]'),
    ).toBeVisible();
  });

  // ── Selection ─────────────────────────────────────────────────────────

  test('clicking an item selects it', async ({ page }) => {
    await setContent(page, BASIC);
    const first = page.locator('[data-part="item"]').first();
    await first.click();
    await expect(first).toHaveAttribute('aria-selected', 'true');
  });

  test('clicking a different item moves selection', async ({ page }) => {
    await setContent(page, BASIC);
    const items = page.locator('[data-part="item"]');
    await items.first().click();
    await items.nth(1).click();
    await expect(items.first()).toHaveAttribute('aria-selected', 'false');
    await expect(items.nth(1)).toHaveAttribute('aria-selected', 'true');
  });

  test('click emits emptyTortillaTreeChange with value', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTreeChange');
    await page.locator('[data-part="item"]').first().click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('a');
  });

  test('multiple mode allows selecting multiple items', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}
      <empty-tortilla-tree multiple>
        <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    const items = page.locator('[data-part="item"]');
    await items.first().click();
    await items.nth(1).click();
    await expect(items.first()).toHaveAttribute('aria-selected', 'true');
    await expect(items.nth(1)).toHaveAttribute('aria-selected', 'true');
  });

  // ── Expand / collapse ─────────────────────────────────────────────────

  test('clicking indicator expands branch', async ({ page }) => {
    await setContent(page, WITH_BRANCH);
    await page.locator('empty-tortilla-tree-item[value="parent"] [data-part="indicator"]').click();
    await expect(
      page.locator(
        'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
      ),
    ).toHaveAttribute('aria-expanded', 'true');
  });

  test('expanding branch makes children visible', async ({ page }) => {
    await setContent(page, WITH_BRANCH);
    await page.locator('empty-tortilla-tree-item[value="parent"] [data-part="indicator"]').click();
    await expect(
      page.locator('empty-tortilla-tree-item[value="child1"] [data-part="item"]'),
    ).toBeVisible();
  });

  test('clicking indicator again collapses branch', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    const indicator = page.locator(
      'empty-tortilla-tree-item[value="parent"] [data-part="indicator"]',
    );
    await indicator.click();
    await expect(
      page.locator(
        'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
      ),
    ).toHaveAttribute('aria-expanded', 'false');
    await expect(
      page.locator('empty-tortilla-tree-item[value="child1"] [data-part="item"]'),
    ).toBeHidden();
  });

  // ── Keyboard navigation ───────────────────────────────────────────────

  test('one Tab stop: Tab leaves the tree in a single press', async ({ page }) => {
    await setContent(page, `${WITH_DEFAULT_EXPANDED}<button id="after">After</button>`);
    await page.locator('[data-part="item"]').first().focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('the Tab stop follows the row last focused', async ({ page }) => {
    await setContent(page, `${BASIC}<button id="after">After</button>`);
    await page.locator('[data-part="item"]').first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="item"]').nth(1)).toBeFocused();
    await page.locator('#after').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[data-part="item"]').nth(1)).toBeFocused();
  });

  test('ArrowDown moves focus to next visible item', async ({ page }) => {
    await setContent(page, BASIC);
    const items = page.locator('[data-part="item"]');
    await items.first().click();
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
  });

  test('ArrowUp moves focus to previous visible item', async ({ page }) => {
    await setContent(page, BASIC);
    const items = page.locator('[data-part="item"]');
    await items.nth(1).click();
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(items.first()).toBeFocused();
  });

  test('Home moves focus to first item', async ({ page }) => {
    await setContent(page, BASIC);
    const items = page.locator('[data-part="item"]');
    await items.nth(2).click();
    await page.keyboard.press('Home');
    await expect(items.first()).toBeFocused();
  });

  test('End moves focus to last visible item', async ({ page }) => {
    await setContent(page, BASIC);
    const items = page.locator('[data-part="item"]');
    await items.first().click();
    await page.keyboard.press('End');
    await expect(items.last()).toBeFocused();
  });

  test('ArrowRight leaves a collapsed branch closed; Enter opens it', async ({ page }) => {
    await setContent(page, WITH_BRANCH);
    const parentItem = page.locator(
      'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
    );
    await parentItem.click();
    await expect(parentItem).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(parentItem).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(parentItem).toHaveAttribute('aria-expanded', 'true');
  });

  test('ArrowRight on expanded branch moves to first child', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    const parentItem = page.locator(
      'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
    );
    await parentItem.click();
    await expect(parentItem).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(
      page.locator('empty-tortilla-tree-item[value="child1"] [data-part="item"]'),
    ).toBeFocused();
  });

  test('ArrowLeft leaves an expanded branch open; Enter closes it', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    const parentItem = page.locator(
      'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
    );
    await parentItem.click();
    await expect(parentItem).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(parentItem).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(parentItem).toHaveAttribute('aria-expanded', 'false');
  });

  test('ArrowLeft on leaf moves focus to parent', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    const child = page.locator('empty-tortilla-tree-item[value="child1"] [data-part="item"]');
    await child.click();
    await expect(child).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(
      page.locator(
        'empty-tortilla-tree-item[value="parent"] > [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]',
      ),
    ).toBeFocused();
  });

  test('Enter selects focused item', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaTreeChange');
    const first = page.locator('[data-part="item"]').first();
    await first.click();
    await expect(first).toBeFocused();
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events.length).toBeGreaterThanOrEqual(1);
  });

  // ── Disabled ──────────────────────────────────────────────────────────

  test('disabled tree has aria-disabled="true"', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<empty-tortilla-tree disabled><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
    );
    await expect(page.locator('[role="tree"]')).toHaveAttribute('aria-disabled', 'true');
  });

  test('disabled tree does not emit on click', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<empty-tortilla-tree disabled><empty-tortilla-tree-item value="a" label="A"></empty-tortilla-tree-item></empty-tortilla-tree>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaTreeChange');
    await page.locator('[data-part="item"]').click({ force: true });
    const events = await getEvents();
    expect(events).toHaveLength(0);
  });

  // ── Accessibility ─────────────────────────────────────────────────────

  test('axe audit passes — basic', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with branch expanded', async ({ page }) => {
    await setContent(page, WITH_DEFAULT_EXPANDED);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<empty-tortilla-tree disabled><empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item></empty-tortilla-tree>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ──────────────────────────────────────────────────

  test('visual: tree-default', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}
      <empty-tortilla-tree default-expanded="src" default-selected="index">
        <empty-tortilla-tree-item value="src" label="src">
          <span slot="indicator">▶</span>
          <empty-tortilla-tree-item value="app" label="App.tsx"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="index" label="index.ts"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    await expect(page).toHaveScreenshot('tree-default.png');
  });

  test('visual: tree-collapsed', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}
      <empty-tortilla-tree>
        <empty-tortilla-tree-item value="src" label="src">
          <span slot="indicator">▶</span>
          <empty-tortilla-tree-item value="app" label="App.tsx"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="README.md"></empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    await expect(page).toHaveScreenshot('tree-collapsed.png');
  });
  test.describe('expandOnSelect', () => {
    const TREE = `
      <empty-tortilla-tree expand-on-select>
        <empty-tortilla-tree-item value="parent" label="Parent">
          <empty-tortilla-tree-item value="child" label="Child"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="leaf" label="Leaf"></empty-tortilla-tree-item>
      </empty-tortilla-tree>`;

    const row = (page: import('@playwright/test').Page, label: string) =>
      page.locator('[role="treeitem"]').filter({ hasText: new RegExp(`^\\s*${label}\\s*$`) });

    test('a single click on a branch both selects and expands it', async ({ page }) => {
      await setContent(page, TREE);
      await expect(row(page, 'Parent')).toHaveAttribute('aria-expanded', 'false');
      await expect(row(page, 'Child')).toBeHidden();

      await row(page, 'Parent').click();

      await expect(row(page, 'Parent')).toHaveAttribute('aria-expanded', 'true');
      await expect(row(page, 'Parent')).toHaveAttribute('aria-selected', 'true');
      await expect(row(page, 'Child')).toBeVisible();
    });

    test('clicking the branch again collapses it', async ({ page }) => {
      await setContent(page, TREE);
      await row(page, 'Parent').click();
      await expect(row(page, 'Child')).toBeVisible();
      await row(page, 'Parent').click();
      await expect(row(page, 'Child')).toBeHidden();
    });

    test('without the prop, selecting a branch leaves it collapsed', async ({ page }) => {
      await setContent(page, TREE.replace(' expand-on-select', ''));
      await row(page, 'Parent').click();
      await expect(row(page, 'Parent')).toHaveAttribute('aria-selected', 'true');
      await expect(row(page, 'Parent')).toHaveAttribute('aria-expanded', 'false');
      await expect(row(page, 'Child')).toBeHidden();
    });
  });

  test('checkable: a parent check fills its subtree, a child uncheck makes it mixed', async ({
    page,
  }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<style>[data-part="checkbox"]{width:14px;height:14px;border:1px solid #64748b;border-radius:3px;display:inline-block}[data-part="checkbox"][data-state="checked"]{background:#4f46e5}[data-part="checkbox"][data-state="indeterminate"]{background:#a5b4fc}</style>
      <empty-tortilla-tree checkable default-expanded="parent">
        <empty-tortilla-tree-item value="parent" label="Parent">
          <empty-tortilla-tree-item value="child1" label="Child 1"></empty-tortilla-tree-item>
          <empty-tortilla-tree-item value="child2" label="Child 2"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    const getChecks = await spyOnEvent(page, 'emptyTortillaTreeCheck');
    const row = (v: string) =>
      page.locator(`empty-tortilla-tree-item[value="${v}"] [data-part="item"]`).first();
    await page
      .locator('empty-tortilla-tree-item[value="parent"] [data-part="checkbox"]')
      .first()
      .click();
    await expect(row('parent')).toHaveAttribute('aria-checked', 'true');
    await expect(row('child1')).toHaveAttribute('aria-checked', 'true');
    await row('child1').focus();
    await page.keyboard.press('Space');
    await expect(row('child1')).toHaveAttribute('aria-checked', 'false');
    await expect(row('parent')).toHaveAttribute('aria-checked', 'mixed');
    const checks = (await getChecks()) as string[][];
    expect(checks.at(-1)).toEqual(['child2']);
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-tree items added and removed after load', () => {
  const row = (page: Page, value: string) =>
    page.locator(`empty-tortilla-tree-item[value="${value}"] > * > [data-part="item"]`);
  const tabStops = (page: Page) =>
    page
      .locator('[data-part="item"]')
      .evaluateAll((els) =>
        els
          .filter((el) => el.getAttribute('tabindex') === '0')
          .map((el) => el.closest('empty-tortilla-tree-item')!.getAttribute('value')),
      );
  const item = (value: string) =>
    `<empty-tortilla-tree-item value="${value}" label="${value}"></empty-tortilla-tree-item>`;

  test('removing the row that holds the Tab stop keeps the tree reachable', async ({ page }) => {
    await setContent(page, `<button id="before">before</button>${BASIC}`);
    await row(page, 'a').focus();
    await page.keyboard.press('End');
    await expect(row(page, 'c')).toBeFocused();
    await page.evaluate(() =>
      document.querySelector('empty-tortilla-tree-item[value="c"]')!.remove(),
    );
    await expect.poll(() => tabStops(page)).toEqual(['a']);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(row(page, 'a')).toBeFocused();
  });

  test('removing a selected row keeps one Tab stop', async ({ page }) => {
    await setContent(
      page,
      BASIC.replace('<empty-tortilla-tree>', '<empty-tortilla-tree default-selected="b">'),
    );
    await expect.poll(() => tabStops(page)).toEqual(['b']);
    await page.evaluate(() =>
      document.querySelector('empty-tortilla-tree-item[value="b"]')!.remove(),
    );
    await expect.poll(() => tabStops(page)).toEqual(['a']);
  });

  test('checkable: a child appended under a leaf makes it a branch, with a check state', async ({
    page,
  }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<empty-tortilla-tree checkable default-expanded="docs">
        <empty-tortilla-tree-item value="docs" label="docs"></empty-tortilla-tree-item>
        <empty-tortilla-tree-item value="readme" label="readme"></empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    await expect(row(page, 'docs')).not.toHaveAttribute('aria-expanded', /.*/);
    await page.evaluate((html) => {
      document
        .querySelector('empty-tortilla-tree-item[value="docs"]')!
        .insertAdjacentHTML('beforeend', html);
    }, item('guide'));
    await expect(row(page, 'docs')).toHaveAttribute('aria-expanded', 'true');
    await expect(row(page, 'guide')).toHaveAttribute('aria-checked', 'false');
    await expect(row(page, 'guide')).toHaveAttribute('aria-level', '2');
    await expect(
      page.locator('empty-tortilla-tree-item[value="guide"] [data-part="checkbox"]'),
    ).toHaveCount(1);
    expect(
      await page
        .locator('empty-tortilla-tree-item[value="guide"]')
        .evaluate((el) => el.parentElement?.getAttribute('role')),
    ).toBe('group');
    // Appended at the top level too: a row with a checkbox.
    await page.evaluate((html) => {
      document.querySelector('empty-tortilla-tree')!.insertAdjacentHTML('beforeend', html);
    }, item('late'));
    await expect(row(page, 'late')).toHaveAttribute('aria-checked', 'false');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('an item appended to the tree host joins role=tree, last; one prepended goes first', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    await page.evaluate(
      (html) => {
        const tree = document.querySelector('empty-tortilla-tree')!;
        tree.insertAdjacentHTML('beforeend', html[0]);
        tree.insertAdjacentHTML('afterbegin', html[1]);
      },
      [item('last'), item('first')],
    );
    await expect
      .poll(() =>
        page
          .locator('[role="tree"] > empty-tortilla-tree-item')
          .evaluateAll((els) => els.map((el) => el.getAttribute('value'))),
      )
      .toEqual(['first', 'a', 'b', 'c', 'last']);
    await expect(row(page, 'last')).toHaveAttribute('role', 'treeitem');
    // One Tab stop; nothing focused or selected yet, so on the first row.
    await expect.poll(() => tabStops(page)).toEqual(['first']);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a branch whose last child is removed becomes a leaf', async ({ page }) => {
    await setContent(
      page,
      `${ITEM_STYLES}<empty-tortilla-tree default-expanded="p">
        <empty-tortilla-tree-item value="p" label="P">
          <empty-tortilla-tree-item value="only" label="Only"></empty-tortilla-tree-item>
        </empty-tortilla-tree-item>
      </empty-tortilla-tree>`,
    );
    await expect(row(page, 'p')).toHaveAttribute('aria-expanded', 'true');
    await page.evaluate(() =>
      document.querySelector('empty-tortilla-tree-item[value="only"]')!.remove(),
    );
    await expect(row(page, 'p')).not.toHaveAttribute('aria-expanded', /.*/);
    await expect(page.locator('[data-part="children"]')).toHaveCount(0);
  });
});

test.describe('empty-tortilla-tree — the first painted frame (2026-11-22)', () => {
  interface Frame {
    rows: string[];
    selected: string[];
    expanded: string[];
  }

  /**
   * Builds a tree in `#host` inside an animation frame, as a component's re-render does (a
   * panel's content created when it opens), and records what each of the next 20 frames
   * paints: a ResizeObserver's first notification comes after every animation-frame callback
   * and after layout, just before paint. A row counts once it is laid out and visible (an
   * item is `visibility: hidden` until it hydrates, and a closed branch hides its rows).
   */
  async function framesOfTreeBuiltInAFrame(page: Page, how: 'markup' | 'properties') {
    return page.evaluate(
      (how) =>
        new Promise<Frame[]>((resolve) => {
          const log: Frame[] = [];
          const text = (row: Element) =>
            (row.querySelector('[data-part="label"]')?.textContent ?? '').trim();
          let n = 0;
          const tick = () => {
            const ro = new ResizeObserver(() => {
              ro.disconnect();
              const rows = Array.from(document.querySelectorAll('#host [role="treeitem"]')).filter(
                (r) =>
                  r.getClientRects().length > 0 && getComputedStyle(r).visibility === 'visible',
              );
              log.push({
                rows: rows.map(text),
                selected: rows.filter((r) => r.ariaSelected === 'true').map(text),
                expanded: rows.filter((r) => r.ariaExpanded === 'true').map(text),
              });
              if (++n < 20) requestAnimationFrame(tick);
              else resolve(log);
            });
            ro.observe(document.documentElement);
          };
          requestAnimationFrame(tick);
          requestAnimationFrame(() => {
            const host = document.querySelector('#host')!;
            host.innerHTML = '';
            const tree = document.createElement('empty-tortilla-tree');
            tree.setAttribute('aria-label', 'Files');
            tree.setAttribute('default-expanded', 'src,lib');
            tree.setAttribute('default-selected', 'index');
            // A framework sets a known element's props as properties: no `value` attribute
            // until the item renders and reflects it.
            const item = (value: string, label: string, children: HTMLElement[] = []) => {
              const el = document.createElement('empty-tortilla-tree-item') as HTMLElement & {
                value?: string;
                label?: string;
              };
              if (how === 'markup') el.setAttribute('value', value);
              else el.value = value;
              el.label = label;
              el.append(...children);
              return el;
            };
            tree.append(
              item('src', 'src', [
                item('lib', 'lib', [item('util', 'util.ts')]),
                item('index', 'index.ts'),
              ]),
              item('docs', 'docs', [item('readme', 'README.md')]),
            );
            host.append(tree);
          });
        }),
      how,
    );
  }

  for (const how of ['markup', 'properties'] as const) {
    test(`a tree built by a re-render paints its defaults in its first frame (${how})`, async ({
      page,
    }) => {
      // The tree's code is loaded first (the lazy build fetches it on first use).
      await setContent(
        page,
        `<div id="host"><empty-tortilla-tree aria-label="Warm-up">
          <empty-tortilla-tree-item value="x" label="x"></empty-tortilla-tree-item>
        </empty-tortilla-tree></div>`,
      );
      const frames = await framesOfTreeBuiltInAFrame(page, how);
      // The tree used to hand its defaults to the items once they had painted: a frame of
      // collapsed, unselected rows, then the defaults (the twitch).
      expect(frames.find((f) => f.rows.length > 0)).toEqual({
        rows: ['src', 'lib', 'util.ts', 'index.ts', 'docs'],
        selected: ['index.ts'],
        expanded: ['src', 'lib'],
      });
      expect(frames[frames.length - 1]).toEqual(frames.find((f) => f.rows.length > 0));
    });
  }
});

// ── A reader's focus on the tree itself ──────────────────────────────────────────────────────

test.describe('empty-tortilla-tree — focus on the tree itself', () => {
  const PAGE = `
    ${ITEM_STYLES}
    <style>[data-empty-tortilla-component-name="tree"] { padding: 24px; }</style>
    <button id="before">before</button>
    <empty-tortilla-tree aria-label="Files" default-selected="b">
      <empty-tortilla-tree-item value="a" label="Alpha"></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="b" label="Beta"></empty-tortilla-tree-item>
      <empty-tortilla-tree-item value="c" label="Gamma"></empty-tortilla-tree-item>
    </empty-tortilla-tree>
    <button id="after">after</button>`;
  const activeTag = (page: Page) => page.evaluate(() => document.activeElement?.tagName);

  test('the tree takes focus for its row, and is no Tab stop', async ({ page }) => {
    await setContent(page, PAGE);
    const tree = page.getByRole('tree', { name: 'Files' });
    const stop = page.getByRole('treeitem', { name: 'Beta' });
    await expect(tree).toHaveAttribute('tabindex', '-1');
    await expect(stop).toHaveAttribute('tabindex', '0');
    await page.locator('#before').focus();
    // What NVDA's Tab does in browse mode: focus, by script, on the first thing after its
    // cursor that takes it. Firefox reports the tree as that thing, and it took no focus: the
    // Tab did nothing, at every press (2026-12-13).
    await tree.evaluate((el: HTMLElement) => el.focus());
    await expect(stop).toBeFocused();
    // Still one Tab stop, in both directions.
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#before')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(stop).toBeFocused();
  });

  test('a press on the tree’s own box leaves focus on nothing, as before', async ({ page }) => {
    await setContent(page, PAGE);
    const tree = page.getByRole('tree', { name: 'Files' });
    await page.locator('#before').focus();
    // Its padding: no row under the pointer.
    await tree.click({ position: { x: 4, y: 4 } });
    expect(await activeTag(page)).toBe('BODY');
    // A press on a row is the row's, and the roving stop follows it.
    await page.getByRole('treeitem', { name: 'Gamma' }).click();
    await expect(page.getByRole('treeitem', { name: 'Gamma' })).toBeFocused();
    await tree.click({ position: { x: 4, y: 4 } });
    expect(await activeTag(page)).toBe('BODY');
    // The next Tab goes on from where the press was: into the tree.
    await tree.evaluate((el: HTMLElement) => el.focus());
    await expect(page.getByRole('treeitem', { name: 'Gamma' })).toBeFocused();
  });

  test('a disabled tree takes no focus', async ({ page }) => {
    await setContent(page, PAGE);
    const tree = page.getByRole('tree', { name: 'Files' });
    await page.locator('empty-tortilla-tree').evaluate((el: any) => (el.disabled = true));
    await expect(tree).not.toHaveAttribute('tabindex');
    await page.locator('#before').focus();
    await tree.evaluate((el: HTMLElement) => el.focus());
    await expect(page.locator('#before')).toBeFocused();
    await page.locator('empty-tortilla-tree').evaluate((el: any) => (el.disabled = false));
    await expect(tree).toHaveAttribute('tabindex', '-1');
  });
});
