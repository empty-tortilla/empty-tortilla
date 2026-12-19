import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

const LOCATIONS = `
  <empty-tortilla-cascader-option value="ny" label="New York">
    <empty-tortilla-cascader-option value="nyc" label="New York City">
      <empty-tortilla-cascader-option value="manhattan" label="Manhattan"></empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option value="brooklyn" label="Brooklyn"></empty-tortilla-cascader-option>
    </empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option value="ca" label="California">
    <empty-tortilla-cascader-option value="la" label="Los Angeles"></empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option value="tx" label="Texas" disabled></empty-tortilla-cascader-option>
`;

test.describe('empty-tortilla-cascader', () => {
  test('shows the placeholder, then opens on trigger click to reveal the root column', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader placeholder="Pick a location">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    const trigger = page.locator('[data-part="trigger-button"]');
    await expect(trigger).toHaveText('Pick a location');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const rootColumn = page.locator('[data-part="column"]').first();
    await expect(rootColumn.locator('empty-tortilla-listbox-option')).toHaveCount(3);
  });

  test('selecting a branch reveals the next column; selecting its leaf commits and closes', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await page.locator('[data-part="trigger-button"]').click();

    await page.locator('[data-part="column"]').first().getByText('California').click();
    await expect(page.locator('[data-part="column"]')).toHaveCount(2);
    expect(await getEvents()).toEqual([]); // no commit yet — "California" has children

    await page.locator('[data-part="column"]').nth(1).getByText('Los Angeles').click();

    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('[data-part="trigger-button"]')).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText(
      'California / Los Angeles',
    );
    expect(await getEvents()).toEqual([['ca', 'la']]);
  });

  test('a disabled option cannot be selected', async ({ page }) => {
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await page.locator('[data-part="trigger-button"]').click();

    await page.locator('[data-part="column"]').first().getByText('Texas').click();
    await expect(page.locator('[data-part="column"]')).toHaveCount(1);
    expect(await getEvents()).toEqual([]);
  });

  test('changeOnSelect commits a branch selection immediately while still revealing its children', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader change-on-select>${LOCATIONS}</empty-tortilla-cascader>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await page.locator('[data-part="trigger-button"]').click();

    await page.locator('[data-part="column"]').first().getByText('California').click();

    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('[data-part="column"]')).toHaveCount(2);
    expect(await getEvents()).toEqual([['ca']]);
  });

  test('keyboard: ArrowDown moves within a column, Enter selects, Escape closes and refocuses the trigger', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    const trigger = page.locator('[data-part="trigger-button"]');
    await trigger.click();

    const rootListbox = page
      .locator('[data-part="column"] [data-empty-tortilla-component-name="listbox"]')
      .first();
    await rootListbox.focus();
    await expect(rootListbox).toBeFocused();
    // Focus seeds the cursor on the first option, so one ArrowDown lands on "California".
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter'); // selects ca — reveals column 2, does not commit
    await expect(page.locator('[data-part="column"]')).toHaveCount(2);

    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('keyboard: moving the cursor down a column neither reveals a column nor commits', async ({
    page,
  }) => {
    // Regression for the bug that made keyboard use impossible: with the listbox default
    // (selection follows focus), the first ArrowDown committed the option it landed on,
    // revealed its children and moved focus into them — so options further down a column
    // could never be reached at all.
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await page.locator('[data-part="trigger-button"]').click();

    const rootListbox = page
      .locator('[data-part="column"] [data-empty-tortilla-component-name="listbox"]')
      .first();
    await expect(rootListbox).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');

    await expect(page.locator('[data-part="column"]')).toHaveCount(1);
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
    expect(await getEvents()).toEqual([]);
  });

  test('keyboard: ArrowRight steps into a branch, ArrowLeft collapses back out', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await page.locator('[data-part="trigger-button"]').click();
    const columns = page.locator('[data-part="column"]');
    await expect(columns).toHaveCount(1);
    // Focus moves into the column a frame after the open; a key sent before it lands on the
    // trigger.
    await expect(
      columns.nth(0).locator('[data-empty-tortilla-component-name="listbox"]'),
    ).toBeFocused();

    // In: cursor is on "New York" (seeded on focus), so ArrowRight reveals its children and
    // moves focus there — a cursor move deeper, not a choice.
    await page.keyboard.press('ArrowRight');
    await expect(columns).toHaveCount(2);
    await expect(
      columns.nth(1).locator('[data-empty-tortilla-component-name="listbox"]'),
    ).toBeFocused();
    expect(await getEvents()).toEqual([]);

    // Deeper still.
    await page.keyboard.press('ArrowRight');
    await expect(columns).toHaveCount(3);

    // Out: the column collapses rather than merely losing focus, so "back" is visible.
    await page.keyboard.press('ArrowLeft');
    await expect(columns).toHaveCount(2);
    await page.keyboard.press('ArrowLeft');
    await expect(columns).toHaveCount(1);
    await expect(
      columns.nth(0).locator('[data-empty-tortilla-component-name="listbox"]'),
    ).toBeFocused();

    // At the first column ArrowLeft is inert — Escape is what closes.
    await page.keyboard.press('ArrowLeft');
    await expect(columns).toHaveCount(1);
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    expect(await getEvents()).toEqual([]);
  });

  test('keyboard: each level takes focus already naming its first option', async ({ page }) => {
    // A level that took focus and named its option a render later was read twice by NVDA in
    // Chrome: as a list with no active option (out of focus mode), then as the option.
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    await page.evaluate(() => {
      const seen: string[] = [];
      (window as unknown as { __named: string[] }).__named = seen;
      document.addEventListener('focusin', (e) => {
        const el = e.target as HTMLElement;
        if (el.getAttribute('role') !== 'listbox') return;
        const id = el.getAttribute('aria-activedescendant');
        seen.push(id ? (document.getElementById(id)?.textContent ?? '').trim() : '(none)');
      });
    });
    const named = () => page.evaluate(() => (window as unknown as { __named: string[] }).__named);
    const columns = page.locator('[data-part="column"]');
    const list = (level: number) =>
      columns.nth(level).locator('[data-empty-tortilla-component-name="listbox"]');

    await page.locator('[data-part="trigger-button"]').focus();
    await page.keyboard.press('Enter');
    await expect(list(0)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(list(1)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(list(2)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(list(1)).toBeFocused();
    const seen = await named();
    expect(seen).toHaveLength(4);
    expect(seen[0]).toContain('New York');
    expect(seen[1]).toContain('New York City');
    expect(seen[2]).toContain('Manhattan');
    // Back out: the level keeps the cursor it had.
    expect(seen[3]).toContain('New York City');
    expect(seen.join()).not.toContain('(none)');
  });

  test('keyboard: a full walk to a leaf commits the path and returns focus to the trigger', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    const trigger = page.locator('[data-part="trigger-button"]');
    await trigger.focus();
    await page.keyboard.press('Enter'); // open

    // Each key waits for the column it acts on to actually hold focus first, the way a human's
    // keystrokes are naturally paced: revealing a column creates its listbox, which renders on
    // its own schedule, so a press landing in the same tick as the previous one has no column
    // to act on yet. Asserting the precondition also documents what each key depends on.
    const columns = page.locator('[data-part="column"]');
    const columnListbox = (i: number) =>
      columns.nth(i).locator('[data-empty-tortilla-component-name="listbox"]');

    await expect(columnListbox(0)).toBeFocused();
    await page.keyboard.press('ArrowRight'); // into New York
    await expect(columnListbox(1)).toBeFocused();
    await page.keyboard.press('ArrowRight'); // into New York City
    await expect(columns).toHaveCount(3);
    await expect(columnListbox(2)).toBeFocused();
    await page.keyboard.press('Enter'); // commit the leaf the cursor sits on (Manhattan)

    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText(
      'New York / New York City / Manhattan',
    );
    expect(await getEvents()).toEqual([['ny', 'nyc', 'manhattan']]);
  });

  test('reopening re-derives the browsed columns from a value set before opening', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-cascader>${LOCATIONS}</empty-tortilla-cascader>`);
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-cascader') as HTMLElement & {
        value: string[];
      };
      el.value = ['ny', 'nyc'];
    });
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText(
      'New York / New York City',
    );

    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="column"]')).toHaveCount(3);
    await expect(
      page.locator('[data-part="column"]').nth(2).locator('empty-tortilla-listbox-option'),
    ).toHaveCount(2);
  });

  test('disabled: trigger is disabled and cannot be opened', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader disabled>${LOCATIONS}</empty-tortilla-cascader>`,
    );
    const trigger = page.locator('[data-part="trigger-button"]');
    await expect(trigger).toBeDisabled();
  });

  test('readonly: clicking the trigger does not open the panel', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader readonly>${LOCATIONS}</empty-tortilla-cascader>`,
    );
    const trigger = page.locator('[data-part="trigger-button"]');
    await trigger.click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    await page.locator('[data-part="trigger-button"]').click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // Shared polished demo styling for the two visual snapshots below — a plausible real-world
  // look (rounded trigger, elevated panel, teal selected/active accents, no UA <ul> bullets),
  // matching the same visual language transfer.stories.ts/listbox.stories.ts's own styled
  // stories already use for the identical composed empty-tortilla-listbox parts.
  const DEMO_STYLE = `<style>
  #demo { font: 14px/1.4 -apple-system, BlinkMacSystemFont, sans-serif; color: #1f2937; }
  #demo [data-part="trigger-button"] {
    display: inline-flex; align-items: center; gap: 10px; min-width: 200px;
    padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff;
    cursor: pointer; text-align: left;
  }
  #demo [data-part="trigger-button"]:hover { border-color: #9ca3af; }
  #demo [data-part="trigger-label"] { flex: 1; }
  #demo [data-part="trigger-label"][data-state="empty"] { color: #9ca3af; }
  #demo [data-part="chevron"] { width: 16px; height: 16px; color: #6b7280; flex-shrink: 0; }
  /* The chevron only says it is open (data-open); turning it over is the stylesheet's. */
  #demo [data-part="chevron"][data-open] { transform: rotate(180deg); }
  #demo [data-part="panel"] {
    margin-top: 4px; border-radius: 10px; background: #fff;
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12), 0 0 0 1px #e5e7eb;
    overflow: hidden;
  }
  #demo [data-part="panel-columns"] { display: flex; }
  #demo [data-part="column"] { width: 180px; padding: 4px; border-right: 1px solid #f3f4f6; }
  #demo [data-part="column"]:last-child { border-right: none; }
  /* outline:none on the listbox's own <ul> (its roving tab stop, focused programmatically by
     cascader's focusColumn()) keeps the native focus rectangle off the whole column — which
     would otherwise appear in this baseline only when focus arrived via the keyboard, since
     Chromium sets :focus-visible for keyboard focus but not for a click-driven .focus(). */
  #demo [data-part="column"] ul { list-style: none; margin: 0; padding: 0; outline: none; }
  #demo empty-tortilla-listbox-option {
    display: block;
  }
  #demo [data-empty-tortilla-component-name="listbox-option"] {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 7px 10px; border-radius: 6px; cursor: default;
  }
  #demo [data-empty-tortilla-component-name="listbox-option"][aria-selected="true"],
  #demo [data-empty-tortilla-component-name="listbox-option"][aria-current="true"] {
    background: #ccfbf1; color: #0f766e; font-weight: 500;
  }
  /* A ring, not a background swap — composes on top of the selected background above
     instead of masking it when an option is both selected and keyboard-active. */
  #demo [data-empty-tortilla-component-name="listbox-option"][data-state~="active"] {
    box-shadow: inset 0 0 0 2px #14b8a6;
  }
  #demo [data-part="branch-indicator"] { color: #9ca3af; font-size: 12px; }
  #demo [data-empty-tortilla-component-name="cascader"][data-state="disabled"] [data-part="trigger-button"] { opacity: 0.5; }
</style>`;

  test('visual: cascader-closed', async ({ page }) => {
    await setContent(
      page,
      `${DEMO_STYLE}
      <empty-tortilla-cascader id="demo" placeholder="Select a location">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    await expect(page).toHaveScreenshot('cascader-closed.png');
  });

  test('visual: cascader-open-two-columns', async ({ page }) => {
    await setContent(
      page,
      `${DEMO_STYLE}
      <empty-tortilla-cascader id="demo">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    await page.locator('[data-part="trigger-button"]').click();
    await page.locator('[data-part="column"]').first().getByText('New York').click();
    // Settle the DOM (column reveal + keyboard focus RAF) before the screenshot.
    await page.locator('[data-part="column"]').nth(1).waitFor({ state: 'visible' });
    await expect(page).toHaveScreenshot('cascader-open-two-columns.png');
  });
  // ── Vertical orientation ──────────────────────────────────────────────────

  test.describe('orientation="vertical"', () => {
    const VERTICAL = `<empty-tortilla-cascader orientation="vertical" placeholder="Pick a location">${LOCATIONS}</empty-tortilla-cascader>`;

    /** A tree row by its visible label — rows are treeitems here, not listbox options. */
    const row = (page: import('@playwright/test').Page, label: string) =>
      page.locator('[role="treeitem"]').filter({ hasText: new RegExp(`^\\s*›?\\s*${label}\\s*$`) });

    test('renders one tree instead of columns, with each level nested under its parent', async ({
      page,
    }) => {
      await setContent(page, VERTICAL);
      await page.locator('[data-part="trigger-button"]').click();

      await expect(page.locator('[role="tree"]')).toHaveCount(1);
      await expect(page.locator('[data-part="column"]')).toHaveCount(0);

      // The child row lives inside its parent item's own role="group", which is what places
      // it directly underneath rather than in a separate column.
      const nested = page.locator(
        'empty-tortilla-tree-item:has(> [data-empty-tortilla-component-name="tree-item"] > [data-part="item"]) [data-part="children"][role="group"] [role="treeitem"]',
      );
      await expect(nested.first()).toBeAttached();
    });

    test('a submenu opens directly underneath its parent row, at the same left edge or deeper', async ({
      page,
    }) => {
      await setContent(page, VERTICAL);
      await page.locator('[data-part="trigger-button"]').click();
      await row(page, 'New York').click();
      await expect(row(page, 'New York City')).toBeVisible();

      const parent = await row(page, 'New York').boundingBox();
      const child = await row(page, 'New York City').boundingBox();
      const sibling = await row(page, 'California').boundingBox();

      // Directly underneath the parent: the child starts at or below the parent's bottom edge
      // and above the next top-level row, i.e. it is inserted between them rather than
      // appended after the whole level (which is what a stacked-column layout would do).
      expect(child!.y).toBeGreaterThanOrEqual(parent!.y + parent!.height - 1);
      expect(child!.y).toBeLessThan(sibling!.y);
      // And it is nested, not to the right in a second column: it never starts left of its
      // parent, and it overlaps the parent's horizontal span rather than sitting beside it.
      expect(child!.x).toBeGreaterThanOrEqual(parent!.x - 1);
      expect(child!.x).toBeLessThan(parent!.x + parent!.width);
    });

    test('ArrowDown/ArrowUp walk every visible row, crossing levels', async ({ page }) => {
      await setContent(page, VERTICAL);
      await page.locator('[data-part="trigger-button"]').click();
      await row(page, 'New York').click();
      await expect(row(page, 'New York City')).toBeVisible();

      // Focus the first row, then walk down: New York → New York City (a child, one level
      // deeper) → California (back out to the top level, past the collapsed NYC subtree).
      await row(page, 'New York').focus();
      await expect(row(page, 'New York')).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(row(page, 'New York City')).toBeFocused();

      await page.keyboard.press('ArrowDown');
      await expect(row(page, 'California')).toBeFocused();

      // ...and back up through the same sequence.
      await page.keyboard.press('ArrowUp');
      await expect(row(page, 'New York City')).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(row(page, 'New York')).toBeFocused();
    });

    test('Enter opens and closes a branch; ArrowRight/Left only step in and out', async ({
      page,
    }) => {
      await setContent(page, VERTICAL);
      await page.locator('[data-part="trigger-button"]').click();
      await row(page, 'New York').focus();
      await expect(row(page, 'New York')).toBeFocused();
      await expect(row(page, 'New York')).toHaveAttribute('aria-expanded', 'false');

      // The arrows never open a branch (the composed tree's map): Enter does.
      await page.keyboard.press('ArrowRight');
      await expect(row(page, 'New York')).toHaveAttribute('aria-expanded', 'false');
      await page.keyboard.press('Enter');
      await expect(row(page, 'New York')).toHaveAttribute('aria-expanded', 'true');
      await expect(row(page, 'New York City')).toBeVisible();

      await page.keyboard.press('ArrowRight');
      await expect(row(page, 'New York City')).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(row(page, 'New York')).toBeFocused();
      await expect(row(page, 'New York')).toHaveAttribute('aria-expanded', 'true');

      await page.keyboard.press('Enter');
      await expect(row(page, 'New York')).toHaveAttribute('aria-expanded', 'false');
      await expect(row(page, 'New York City')).toBeHidden();
    });

    test('Enter on a leaf commits the full path and closes the panel', async ({ page }) => {
      await setContent(page, VERTICAL);
      const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
      const getTreeEvents = await spyOnEvent(page, 'emptyTortillaTreeChange');
      await page.locator('[data-part="trigger-button"]').click();

      await row(page, 'California').focus();
      await expect(row(page, 'California')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(row(page, 'Los Angeles')).toBeVisible();
      await page.keyboard.press('ArrowDown');
      await expect(row(page, 'Los Angeles')).toBeFocused();
      await page.keyboard.press('Enter');

      await expect(page.locator('[data-part="panel"]')).toBeHidden();
      await expect(page.locator('[data-part="trigger-label"]')).toHaveText(
        'California / Los Angeles',
      );
      // Exactly one event, in cascader's own shape: the composed tree's own
      // emptyTortillaTreeChange (a bare path-key string) is stopped at the tree, so it never
      // reaches a consumer.
      expect(await getEvents()).toEqual([['ca', 'la']]);
      expect(await getTreeEvents()).toEqual([]);
    });

    test('clicking a branch reveals its children without committing', async ({ page }) => {
      await setContent(page, VERTICAL);
      const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
      await page.locator('[data-part="trigger-button"]').click();

      await row(page, 'New York').click();
      await expect(row(page, 'New York City')).toBeVisible();
      expect(await getEvents()).toEqual([]);
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('changeOnSelect commits a branch’s partial path and stays open', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader orientation="vertical" change-on-select>${LOCATIONS}</empty-tortilla-cascader>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
      await page.locator('[data-part="trigger-button"]').click();

      await row(page, 'New York').click();
      await expect(row(page, 'New York City')).toBeVisible();
      expect(await getEvents()).toEqual([['ny']]);
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('a disabled option cannot be selected', async ({ page }) => {
      await setContent(page, VERTICAL);
      const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
      await page.locator('[data-part="trigger-button"]').click();

      // force: true because Playwright refuses to click an aria-disabled element — which is
      // itself the first half of the assertion. The forced click then proves the component
      // also refuses it, rather than relying only on the actionability guard.
      await row(page, 'Texas').click({ force: true });
      expect(await getEvents()).toEqual([]);
      await expect(page.locator('[data-part="panel"]')).toBeVisible();
    });

    test('reopening shows the committed path already expanded and selected', async ({ page }) => {
      await setContent(page, VERTICAL);
      await page.locator('[data-part="trigger-button"]').click();
      await row(page, 'New York').click();
      await row(page, 'New York City').click();
      await row(page, 'Brooklyn').click();
      await expect(page.locator('[data-part="panel"]')).toBeHidden();

      await page.locator('[data-part="trigger-button"]').click();
      await expect(row(page, 'New York')).toHaveAttribute('aria-expanded', 'true');
      await expect(row(page, 'New York City')).toHaveAttribute('aria-expanded', 'true');
      await expect(row(page, 'Brooklyn')).toHaveAttribute('aria-selected', 'true');
      await expect(row(page, 'Brooklyn')).toBeVisible();
    });

    test('passes axe with the panel open', async ({ page }) => {
      await setContent(page, VERTICAL);
      await page.locator('[data-part="trigger-button"]').click();
      await row(page, 'New York').click();
      await expect(row(page, 'New York City')).toBeVisible();
      expect((await runAxe(page)).violations).toEqual([]);
    });
    // A vertical counterpart to the horizontal DEMO_STYLE snapshots above: the rows are
    // tree-items here, so nothing in that style block applies and this one is written against
    // the tree's own parts. One guide-rail rule at every depth is what makes the indent
    // compound with nesting.
    const VERTICAL_DEMO_STYLE = `<style>
  #demo { font-family: system-ui, sans-serif; display: inline-block; }
  #demo [data-part="trigger-button"] {
    display: inline-flex; align-items: center; gap: 10px; min-width: 240px;
    padding: 9px 12px; border: 1px solid #d1d5db; border-radius: 10px;
    background: #fff; font: inherit; font-size: 14px; color: #374151; cursor: pointer;
  }
  #demo [data-part="trigger-label"] { flex: 1; text-align: left; }
  #demo [data-part="chevron"] { width: 16px; height: 16px; color: #9ca3af; }
  #demo [data-part="chevron"][data-open] { transform: rotate(180deg); }
  #demo [data-part="panel"] {
    margin-top: 6px; width: 240px; border-radius: 10px; background: #fff;
    box-shadow: 0 8px 20px rgba(15,23,42,0.12), 0 0 0 1px rgba(15,23,42,0.06);
  }
  #demo [data-empty-tortilla-component-name="tree"] { display: block; padding: 6px; outline: none; }
  #demo [data-part="item"] {
    display: flex; align-items: center; gap: 8px; padding: 7px 9px;
    border-radius: 7px; font-size: 14px; color: #475569; cursor: default; outline: none;
  }
  #demo [data-part="item"][aria-selected="true"] { background: #ccfbf1; color: #115e59; }
  #demo [data-part="item"][aria-disabled="true"] { color: #cbd5e1; }
  #demo [data-part="children"] { margin-left: 12px; padding-left: 8px; border-left: 1px solid #e2e8f0; }
  #demo [data-part="branch-indicator"] {
    display: inline-flex; align-items: center; justify-content: center;
    width: 12px; height: 12px; color: #9ca3af; font-size: 13px;
  }
  #demo [data-part="indicator"][data-state="open"] [data-part="branch-indicator"] { transform: rotate(90deg); }
</style>`;

    test('visual: cascader-vertical-nested', async ({ page }) => {
      await setContent(
        page,
        `${VERTICAL_DEMO_STYLE}
        <empty-tortilla-cascader id="demo" orientation="vertical" placeholder="Select a location">${LOCATIONS}</empty-tortilla-cascader>`,
      );
      await page.locator('[data-part="trigger-button"]').click();
      await row(page, 'New York').click();
      await row(page, 'New York City').click();
      // Settle the DOM (both expansions plus the tree's own focus move) before the snapshot.
      await expect(row(page, 'Manhattan')).toBeVisible();
      await expect(page).toHaveScreenshot('cascader-vertical-nested.png');
    });
  });
});

test.describe('empty-tortilla-cascader — trigger, Tab and re-pick (2026-11-15)', () => {
  const OPTIONS = `
    <empty-tortilla-cascader-option value="ny" label="New York">
      <empty-tortilla-cascader-option value="c" label="NYC"></empty-tortilla-cascader-option>
    </empty-tortilla-cascader-option>
    <empty-tortilla-cascader-option value="tx" label="Texas"></empty-tortilla-cascader-option>
  `;
  const trigger = (page: import('@playwright/test').Page) =>
    page.locator('[data-part="trigger-button"]');

  test('one open and one close reach the host, both from the cascader', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location">${OPTIONS}</empty-tortilla-cascader>`,
    );
    await page.evaluate(() => {
      const log: string[] = [];
      (window as any).__log = log;
      const el = document.querySelector('empty-tortilla-cascader')!;
      for (const name of ['emptyTortillaCascaderOpen', 'emptyTortillaCascaderClose'])
        el.addEventListener(name, (e) => log.push(`${name}<${(e.target as Element).localName}>`));
    });
    await trigger(page).click();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => (window as any).__log)).toEqual([
      'emptyTortillaCascaderOpen<empty-tortilla-cascader>',
      'emptyTortillaCascaderClose<empty-tortilla-cascader>',
    ]);
  });

  test('default-open renders the panel open', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location" default-open>${OPTIONS}</empty-tortilla-cascader>`,
    );
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('[data-part="column"]')).toHaveCount(1);
  });

  for (const orientation of ['horizontal', 'vertical']) {
    test(`${orientation}: ArrowDown and Alt+ArrowDown open the closed trigger`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader label="Location" orientation="${orientation}">${OPTIONS}</empty-tortilla-cascader>`,
      );
      await trigger(page).focus();
      await page.keyboard.press('ArrowDown');
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
      const target =
        orientation === 'vertical'
          ? page.locator('[role="treeitem"]').first()
          : page.getByRole('listbox');
      await expect(target).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(trigger(page)).toBeFocused();
      await page.keyboard.press('Alt+ArrowDown');
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    });

    test(`${orientation}: Tab out of the open panel closes it`, async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader label="Location" orientation="${orientation}">${OPTIONS}</empty-tortilla-cascader>
         <input id="next" aria-label="Next" />`,
      );
      await trigger(page).click();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
      const target =
        orientation === 'vertical'
          ? page.locator('[role="treeitem"]').first()
          : page.getByRole('listbox');
      await expect(target).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#next')).toBeFocused();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('[data-part="panel"]')).toBeHidden();
    });

    test(`${orientation}: Tab out of the open panel, last in its frame, closes it`, async ({
      page,
    }) => {
      // Nothing after the cascader can take the focus: Tab goes on to the page around the
      // frame, and the frame's own document is told of no element taking it.
      await setContent(page, `<input id="after" aria-label="After" />`);
      await page.evaluate(
        ([options, o]) => {
          const frame = document.createElement('iframe');
          frame.id = 'frame';
          frame.title = 'Embedded form';
          frame.srcdoc = `<!DOCTYPE html><html lang="en"><head><title>Frame</title>
            <script type="module" src="${location.origin}/build/empty-tortilla.esm.js"></scr${''}ipt></head>
            <body><empty-tortilla-cascader label="Location" orientation="${o}">${options}</empty-tortilla-cascader>
            <p>Nothing to focus down here.</p></body></html>`;
          document.querySelector('#after')!.before(frame);
        },
        [OPTIONS, orientation],
      );
      const frame = page.frameLocator('#frame');
      const button = frame.locator('[data-part="trigger-button"]');
      await expect(button).toBeVisible();
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      const target =
        orientation === 'vertical'
          ? frame.locator('[role="treeitem"]').first()
          : frame.getByRole('listbox');
      await expect(target).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(frame.locator('[data-part="panel"]')).toBeHidden();
    });

    test(`${orientation}: the label slot names the popup`, async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-cascader orientation="${orientation}"><span slot="label">Emplacement</span>${OPTIONS}</empty-tortilla-cascader>`,
      );
      await trigger(page).click();
      const role = orientation === 'vertical' ? 'tree' : 'listbox';
      await expect(page.getByRole(role, { name: 'Emplacement' })).toBeVisible();
    });
  }

  test('readonly: ArrowDown leaves it closed', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location" readonly>${OPTIONS}</empty-tortilla-cascader>`,
    );
    await trigger(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('vertical: Enter on the committed leaf keeps it selected, closes, and emits nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location" orientation="vertical">${OPTIONS}</empty-tortilla-cascader>`,
    );
    await page.locator('empty-tortilla-cascader').evaluate((el: any) => (el.value = ['tx']));
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await trigger(page).click();
    const texas = page.locator('[role="treeitem"]').filter({ hasText: /^\s*Texas\s*$/ });
    await expect(texas).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await getEvents()).toEqual([]);
    expect(await page.locator('empty-tortilla-cascader').evaluate((el: any) => el.value)).toEqual([
      'tx',
    ]);
    await trigger(page).click();
    await expect(texas).toHaveAttribute('aria-selected', 'true');
  });

  test('vertical, changeOnSelect: a second click on the committed branch keeps it selected', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location" orientation="vertical" change-on-select>${OPTIONS}</empty-tortilla-cascader>`,
    );
    await trigger(page).click();
    const ny = page.locator('[role="treeitem"]').filter({ hasText: /^\s*›?\s*New York\s*$/ });
    await ny.click();
    await expect(ny).toHaveAttribute('aria-selected', 'true');
    await expect(ny).toHaveAttribute('aria-expanded', 'true');
    // The tree's own deselect is what a second click would trigger: record its change event.
    await page.evaluate(() => {
      const log: unknown[] = [];
      (window as any).__treeChanges = log;
      document
        .querySelector('empty-tortilla-tree')!
        .addEventListener('emptyTortillaCascaderChange', (e) =>
          log.push((e as CustomEvent).detail),
        );
    });
    await ny.click();
    // The second click only folds the branch; wait for that render to settle before reading.
    await expect(ny).toHaveAttribute('aria-expanded', 'false');
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))));
    await expect(ny).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => (window as any).__treeChanges)).toEqual([]);
    expect(await page.locator('empty-tortilla-cascader').evaluate((el: any) => el.value)).toEqual([
      'ny',
    ]);
  });

  test('horizontal: Enter or a click on the committed leaf closes the panel, emitting nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location">${OPTIONS}</empty-tortilla-cascader>`,
    );
    await page.locator('empty-tortilla-cascader').evaluate((el: any) => (el.value = ['tx']));
    const getEvents = await spyOnEvent(page, 'emptyTortillaCascaderChange');
    await trigger(page).click();
    await expect(page.getByRole('listbox')).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    await trigger(page).click();
    await page.getByRole('option', { name: 'Texas' }).click();
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await getEvents()).toEqual([]);
  });
});

test.describe('empty-tortilla-cascader — browsing is not selecting', () => {
  test('a branch says it has sub-options, and the browsed branch is current, not selected', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Place">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    await page.locator('[data-part="trigger-button"]').click();
    const ny = page.getByRole('option', { name: /^New York\W+has sub-options/ });
    await expect(ny).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(ny).toHaveAttribute('aria-current', 'true');
    await expect(ny).toHaveAttribute('aria-selected', 'false');
    // A leaf carries no sub-options text.
    await expect(page.getByRole('option', { name: 'Texas', exact: true })).toBeVisible();
    // Named by the label and the branch text only: no chevron, no list marker of the bare <ul>.
    await expect(ny).toHaveAccessibleName(/^New York\W+has sub-options$/);
  });

  test('a host aria-label names the trigger and the first column', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader aria-label="Where">
        <empty-tortilla-cascader-option value="a" label="Alpha"></empty-tortilla-cascader-option>
      </empty-tortilla-cascader>`,
    );
    await expect(page.getByRole('combobox', { name: 'Where' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Where' }).click();
    await expect(page.getByRole('listbox', { name: 'Where' })).toBeVisible();
  });
});

test.describe('empty-tortilla-cascader — the frame that opens the panel (2026-11-22)', () => {
  const trigger = (page: import('@playwright/test').Page) =>
    page.locator('[data-part="trigger-button"]');

  interface Frame {
    rows: string[];
    selected: string[];
    expanded: string[];
    focused: string | null;
  }

  /**
   * Records what each of the next `count` frames paints: a ResizeObserver's first notification
   * comes after every animation-frame callback (Stencil renders in one) and after layout, just
   * before paint. A row counts once its tree-item is hydrated (it is `visibility: hidden` until
   * then) and it is not in a closed branch.
   */
  async function recordFrames(page: import('@playwright/test').Page, count: number) {
    await page.evaluate((total) => {
      const log: Frame[] = [];
      (window as any).__frames = log;
      const text = (el: Element) => (el.textContent ?? '').replace('›', '').trim();
      let n = 0;
      const tick = () => {
        const ro = new ResizeObserver(() => {
          ro.disconnect();
          const rows = Array.from(document.querySelectorAll<HTMLElement>('[role="treeitem"]'));
          const painted = rows.filter(
            (r) => r.getClientRects().length > 0 && getComputedStyle(r).visibility === 'visible',
          );
          const active = document.activeElement as HTMLElement | null;
          log.push({
            rows: painted.map(text),
            selected: painted.filter((r) => r.ariaSelected === 'true').map(text),
            expanded: painted.filter((r) => r.ariaExpanded === 'true').map(text),
            focused: active && rows.includes(active) ? text(active) : null,
          });
        });
        ro.observe(document.documentElement);
        if (++n < total) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, count);
  }

  test('vertical: the first painted frame has the committed row selected, its branches open and the keyboard on it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Location" orientation="vertical">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-cascader') as any).value = ['ny', 'nyc', 'manhattan'];
    });
    // A first open loads the tree's code (the lazy build fetches it on first use); the frame
    // under test is a reopen, as when a person comes back to a field they filled.
    await trigger(page).click();
    await expect(page.getByRole('treeitem', { name: 'Manhattan' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');

    await recordFrames(page, 40);
    await trigger(page).click();
    await page.waitForFunction(() => (window as any).__frames.length >= 40);
    const frames: Frame[] = await page.evaluate(() => (window as any).__frames);
    // The tree used to paint once collapsed and unselected, then expand a frame later (the
    // twitch), and the keyboard arrived later still.
    expect(frames.find((f) => f.rows.length > 0)).toEqual({
      rows: ['New York', 'New York City', 'Manhattan', 'Brooklyn', 'California', 'Texas'],
      selected: ['Manhattan'],
      expanded: ['New York', 'New York City'],
      focused: 'Manhattan',
    });
  });

  test('focus moves in without componentOnReady(), as in the custom-elements build', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-cascader label="Columns">${LOCATIONS}</empty-tortilla-cascader>
       <empty-tortilla-cascader label="Tree" orientation="vertical">${LOCATIONS}</empty-tortilla-cascader>`,
    );
    // The lazy build gives every host componentOnReady(); the custom-elements build (what the
    // framework wrappers and Storybook load) has none. Take it away from the composed parts.
    const missing = await page.evaluate(() => {
      const tags = ['tree', 'tree-item', 'listbox', 'listbox-option'].map(
        (t) => `empty-tortilla-${t}`,
      );
      for (const tag of tags) {
        for (let p = customElements.get(tag)?.prototype; p && p !== HTMLElement.prototype; ) {
          if (Object.prototype.hasOwnProperty.call(p, 'componentOnReady'))
            delete (p as any).componentOnReady;
          p = Object.getPrototypeOf(p);
        }
      }
      return tags.every((t) => !('componentOnReady' in document.createElement(t)));
    });
    expect(missing).toBe(true);

    // Columns: ArrowRight reveals the next column and moves into it on the first press.
    await trigger(page).first().click();
    await expect(page.getByRole('listbox', { name: 'Columns' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('listbox', { name: 'New York' })).toBeFocused();
    await page.keyboard.press('Escape');

    // Tree: opening puts the keyboard on the first row.
    await trigger(page).nth(1).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('treeitem', { name: 'New York' })).toBeFocused();
  });
});
