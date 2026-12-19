import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';
import { dispatchKey, nextFrame } from '../../../e2e-keys';

const THREE_OPTIONS = `
  <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
`;

test.describe('empty-tortilla-listbox', () => {
  test('renders its outer element with role="listbox" and 3 options with role="option"', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toHaveAttribute(
      'role',
      'listbox',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="listbox-option"]')).toHaveCount(
      3,
    );
  });

  test('no list marker on the list or its options, bare markup too', async ({
    page,
    browserName,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">
        <empty-tortilla-listbox-option value="ny" aria-labelledby="ny-label">
          <span id="ny-label">New York</span><span aria-hidden="true">›</span>
        </empty-tortilla-listbox-option>
        ${THREE_OPTIONS}
      </empty-tortilla-listbox>`,
    );
    const list = page.getByRole('listbox', { name: 'Fruit' });
    const types = await list.evaluate((ul) =>
      [ul, ...ul.querySelectorAll('li')].map((el) => getComputedStyle(el).listStyleType),
    );
    expect(types).toEqual(['none', 'none', 'none', 'none', 'none']);
    await expect(page.getByRole('option', { name: 'New York', exact: true })).toBeVisible();
    if (browserName !== 'chromium') return;
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as any;
    expect(nodes.filter((n: any) => n.role?.value === 'ListMarker')).toEqual([]);
  });

  test('keyboard: Tab focuses the listbox', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toBeFocused();
  });

  test('keyboard: from the first option (the cursor on focus) ArrowDown selects the second, then the third, and ArrowUp goes back', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const option = (n: number) =>
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(n);
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await expect(option(1)).toHaveAttribute('aria-selected', 'true');
    await expect(option(0)).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('ArrowDown');
    await expect(option(2)).toHaveAttribute('aria-selected', 'true');
    await expect(option(1)).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(option(0)).toHaveAttribute('aria-selected', 'true');
  });

  test('keyboard: ArrowUp does not wrap past the first option', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowUp');
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(0),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('keyboard: End selects the last option, Home returns to the first', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('End');
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(2),
    ).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(0),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('keyboard: skips a disabled option when navigating', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" value="apple">
        <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="banana" label="Banana" disabled></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
      </empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(2),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('keyboard: type-ahead jumps to the option starting with the typed letter', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('c');
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(2),
    ).toHaveAttribute('aria-selected', 'true');
  });

  test('keyboard: a repeated character cycles through the options that start with it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Pantry">
        <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="salt" label="Salt"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="sugar" label="Sugar"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="cat" label="Cat"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="carrot" label="Carrot"></empty-tortilla-listbox-option>
      </empty-tortilla-listbox>`,
    );
    await page.getByRole('listbox').focus();
    await page.keyboard.press('s');
    await expect(page.getByRole('option', { name: 'Salt' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('s');
    await expect(page.getByRole('option', { name: 'Sugar' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    // A longer query starts at the cursor: "c", "a" stays on Cat.
    // Waits out the 500 ms typeahead timeout.
    await page.waitForTimeout(600);
    await page.keyboard.press('c');
    await page.keyboard.press('a');
    await expect(page.getByRole('option', { name: 'Cat' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('keyboard: Alt/Ctrl/Meta + arrows, Home and PageDown are left to the browser', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Size" orientation="horizontal" value="banana">${THREE_OPTIONS}</empty-tortilla-listbox>
       <empty-tortilla-listbox aria-label="Fruit" value="banana">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const [row, column] = [page.getByRole('listbox').nth(0), page.getByRole('listbox').nth(1)];
    await row.focus();
    await nextFrame(page);
    const active = await row.getAttribute('aria-activedescendant');
    expect(await dispatchKey(row, { key: 'ArrowLeft', altKey: true })).toBe(false);
    expect(await dispatchKey(row, { key: 'ArrowRight', metaKey: true })).toBe(false);
    await nextFrame(page);
    expect(await row.evaluate((el) => (el.closest('empty-tortilla-listbox') as any).value)).toBe(
      'banana',
    );
    expect(await row.getAttribute('aria-activedescendant')).toBe(active);
    await column.focus();
    for (const k of [
      { key: 'ArrowDown', ctrlKey: true },
      { key: 'ArrowUp', altKey: true },
      { key: 'Home', ctrlKey: true },
      { key: 'PageDown', metaKey: true },
      { key: 'Enter', ctrlKey: true },
    ]) {
      expect(await dispatchKey(column, k)).toBe(false);
    }
    expect(await column.evaluate((el) => (el.closest('empty-tortilla-listbox') as any).value)).toBe(
      'banana',
    );
    // The plain key still moves.
    await page.keyboard.press('ArrowDown');
    await expect(column.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('mouse: clicking an option selects it and emits emptyTortillaListboxChange', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
    await page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(1).click();
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(1),
    ).toHaveAttribute('aria-selected', 'true');
    const events = await getEvents();
    expect(events).toEqual(['banana']);
  });

  test('mouse: clicking a disabled option does not select it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">
        <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="banana" label="Banana" disabled></empty-tortilla-listbox-option>
      </empty-tortilla-listbox>`,
    );
    await page
      .locator('[data-empty-tortilla-component-name="listbox-option"]')
      .nth(1)
      .click({ force: true });
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(1),
    ).toHaveAttribute('aria-selected', 'false');
  });

  test('a disabled option carries aria-disabled="true"; enabled options do not', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">
        <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
        <empty-tortilla-listbox-option value="banana" label="Banana" disabled></empty-tortilla-listbox-option>
      </empty-tortilla-listbox>`,
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(0),
    ).not.toHaveAttribute('aria-disabled');
    await expect(
      page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(1),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  test('sets aria-activedescendant to the active option id', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
    const list = page.locator('[data-empty-tortilla-component-name="listbox"]');
    await page.keyboard.press('Tab');
    await expect(list).toHaveAttribute(
      'aria-activedescendant',
      (await options.nth(0).getAttribute('id'))!,
    );
    await page.keyboard.press('ArrowDown');
    await expect(list).toHaveAttribute(
      'aria-activedescendant',
      (await options.nth(1).getAttribute('id'))!,
    );
  });

  test('single-select with nothing selected: keyboard focus lends the first option the cursor, and picks nothing', async ({
    page,
  }) => {
    // With focus on the list and no active option, NVDA stays in browse mode and keeps the
    // arrows: it switches to focus mode for a focused option, not for a list.
    await setContent(
      page,
      `<button id="before">before</button>
      <empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>
      <button id="after">after</button>`,
    );
    const getChange = await spyOnEvent(page, 'emptyTortillaListboxChange');
    const list = page.locator('[data-empty-tortilla-component-name="listbox"]');
    const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
    const value = () =>
      page
        .locator('empty-tortilla-listbox')
        .evaluate((el: HTMLElement & { value?: unknown }) => el.value);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(list).toBeFocused();
    await expect(list).toHaveAttribute(
      'aria-activedescendant',
      (await options.nth(0).getAttribute('id'))!,
    );
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
    await expect(options.nth(0)).toHaveAttribute('data-state', 'active');
    expect(await value()).toBeFalsy();
    // Tabbing on commits nothing and leaves no cursor behind.
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await expect(list).not.toHaveAttribute('aria-activedescendant', /.*/);
    await expect(options.nth(0)).toHaveAttribute('data-state', 'default');
    expect(await getChange()).toEqual([]);
    // From the lent cursor the keys move as from any cursor: ArrowDown goes to the second option.
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('ArrowDown');
    expect(await value()).toBe('banana');
    await page.keyboard.press('ArrowDown');
    expect(await value()).toBe('cherry');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  for (const [mode, attrs] of [
    ['single-select', ''],
    ['selection does not follow focus (a cascader column)', 'selection-follows-focus="false"'],
    ['multiple', 'multiple'],
  ] as const) {
    test(`${mode}: the list names its active option inside the event that moved the cursor, not a render later`, async ({
      page,
    }) => {
      // A reader is told of the focus, and reads the list as it is then. Named a render later,
      // the list was first a list with no active option: NVDA read it and its first option,
      // left focus mode, then read the option again (heard at every level of the cascader).
      await setContent(
        page,
        `<button id="before">before</button>
        <empty-tortilla-listbox aria-label="Fruit" ${attrs}>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      const ids = await options.evaluateAll((els) => els.map((el) => el.id));
      // What the list names when each event reaches the document, after the list's own handler.
      await page.evaluate(() => {
        const seen: (string | null)[] = [];
        (window as unknown as { __named: (string | null)[] }).__named = seen;
        const list = document.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
        const note = () => seen.push(list.getAttribute('aria-activedescendant'));
        document.addEventListener('focusin', (e) => e.target === list && note());
        document.addEventListener('keydown', (e) => e.target === list && note());
        document.addEventListener('focusout', (e) => e.target === list && note());
      });
      const named = () =>
        page.evaluate(() => (window as unknown as { __named: (string | null)[] }).__named);

      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      expect(await named()).toEqual([ids[0]]);
      // A move of the cursor too: the option's state and the list's pointer change together.
      await page.keyboard.press('ArrowDown');
      expect(await named()).toEqual([ids[0], ids[1]]);
      await page.keyboard.press('ArrowUp');
      expect((await named()).at(-1)).toBe(ids[0]);
      // A cursor the user placed stays as focus leaves (a lent one is taken back: next test).
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator('#before')).toBeFocused();
      expect((await named()).at(-1)).toBe(ids[0]);
    });
  }

  test('a lent cursor is taken back inside the blur, with the list’s pointer to it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">before</button>
      <empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.evaluate(() => {
      const seen: (string | null)[] = [];
      (window as unknown as { __named: (string | null)[] }).__named = seen;
      const list = document.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
      document.addEventListener(
        'focusout',
        (e) => e.target === list && seen.push(list.getAttribute('aria-activedescendant')),
      );
      // Focus and blur in one task: no render runs between them.
      (list as HTMLElement).focus();
      (list as HTMLElement).blur();
    });
    expect(
      await page.evaluate(() => (window as unknown as { __named: (string | null)[] }).__named),
    ).toEqual([null]);
    const list = page.locator('[data-empty-tortilla-component-name="listbox"]');
    await expect(list).not.toHaveAttribute('aria-activedescendant', /.*/);
  });

  test('ArrowUp and Space pick the option the lent cursor is on, the first', async ({ page }) => {
    const LIST = `<button id="before">before</button>
      <empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`;
    const value = () =>
      page
        .locator('empty-tortilla-listbox')
        .evaluate((el: HTMLElement & { value?: unknown }) => el.value);
    await setContent(page, LIST);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowUp');
    expect(await value()).toBe('apple');

    await setContent(page, LIST);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    expect(await value()).toBe('apple');
  });

  test('a pointer press on the list lends no cursor: the click places it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
    await options.nth(1).click();
    await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toHaveAttribute(
      'aria-activedescendant',
      (await options.nth(1).getAttribute('id'))!,
    );
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
  });

  test('disabled: not focusable and ignores keyboard/click', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" disabled>${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).not.toBeFocused();
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" value="apple">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes when disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" disabled>${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" value="banana">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toHaveScreenshot(
      'listbox-default.png',
    );
  });

  test('visual snapshot — active option', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toHaveScreenshot(
      'listbox-active.png',
    );
  });

  test.describe('multiple mode', () => {
    test('Tab in puts the cursor on the first option without selecting it; Space then checks it', async ({
      page,
    }) => {
      await setContent(
        page,
        `<button id="before">before</button>
         <empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const changes = await spyOnEvent(page, 'emptyTortillaListboxChange');
      const listbox = page.locator('[data-empty-tortilla-component-name="listbox"]');
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await expect(listbox).toBeFocused();
      const first = await options.nth(0).getAttribute('id');
      await expect(listbox).toHaveAttribute('aria-activedescendant', first!);
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
      expect(await changes()).toEqual([]);
      await page.keyboard.press('Space');
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    });

    test('Tab in lands the cursor on the first checked option when there is one', async ({
      page,
    }) => {
      await setContent(
        page,
        `<button id="before">before</button>
         <empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>
         <script>document.querySelector('empty-tortilla-listbox').value = ['cherry'];</script>`,
      );
      const listbox = page.locator('[data-empty-tortilla-component-name="listbox"]');
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      const third = await options.nth(2).getAttribute('id');
      await expect(listbox).toHaveAttribute('aria-activedescendant', third!);
    });

    test('renders aria-multiselectable="true"', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toHaveAttribute(
        'aria-multiselectable',
        'true',
      );
    });

    test('clicking two options selects both; clicking one again deselects only that one', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await options.nth(0).click();
      await options.nth(2).click();
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
      await expect(options.nth(1)).toHaveAttribute('aria-selected', 'false');
      await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');

      await options.nth(0).click();
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
      await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');
    });

    test('emits emptyTortillaListboxChange with the selected values', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
      await page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(0).click();
      await page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(2).click();
      const events = await getEvents();
      expect(events).toEqual([['apple'], ['apple', 'cherry']]);
    });

    test('focus puts the cursor on the first option without selecting; Space then selects it', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      // APG multi-select listbox: focus with nothing selected lands on the first option.
      await page.keyboard.press('Tab');
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await expect(options.nth(0)).toHaveAttribute('data-state', 'active');
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');

      await page.keyboard.press(' ');
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');

      // Arrowing to a second option must not disturb the first one's selection.
      await page.keyboard.press('ArrowDown');
      await expect(options.nth(1)).toHaveAttribute('aria-selected', 'false');
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
    });

    test('axe audit passes in multiple mode with a selection', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      await page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(0).click();
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });

    test('an option that is both selected and active carries both data-state tokens', async ({
      page,
    }) => {
      // A click always moves `_activeIndex` to the clicked option (see listbox.tsx's
      // `selectIndex`), so the option just checked is immediately both selected and active.
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await options.nth(0).click();

      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
      const state = await options.nth(0).getAttribute('data-state');
      expect(state?.split(' ')).toEqual(expect.arrayContaining(['selected', 'active']));
    });
  });

  test.describe('multiple mode — ranges', () => {
    const FIVE = `
      <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option value="durian" label="Durian" disabled></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option value="elderberry" label="Elderberry"></empty-tortilla-listbox-option>
    `;
    const values = (page: import('@playwright/test').Page) =>
      page.locator('empty-tortilla-listbox').evaluate((el: any) => el.value);

    test('Shift+Arrow extends the selection from the anchor and shrinks it again; Ctrl+A selects all', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${FIVE}</empty-tortilla-listbox>`,
      );
      // Focus lands the cursor on the first option (APG); Space selects it.
      await page.keyboard.press('Tab');
      await page.keyboard.press(' ');
      await page.keyboard.press('Shift+ArrowDown');
      await page.keyboard.press('Shift+ArrowDown');
      await expect.poll(() => values(page)).toEqual(['apple', 'banana', 'cherry']);
      await page.keyboard.press('Shift+ArrowUp');
      await expect.poll(() => values(page)).toEqual(['apple', 'banana']);
      await page.keyboard.press('Control+a');
      await expect.poll(() => values(page)).toEqual(['apple', 'banana', 'cherry', 'elderberry']);
      await expect(
        page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(3),
      ).toHaveAttribute('aria-selected', 'false');
      // Everything enabled is selected: Ctrl+A again clears.
      await page.keyboard.press('Control+a');
      await expect.poll(() => values(page)).toEqual([]);
    });

    test('Ctrl+Shift+End still extends the range (the APG binding); Alt+Shift+End does not', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${FIVE}</empty-tortilla-listbox>`,
      );
      // Focus lands the cursor on the first option (APG); Space selects it.
      await page.keyboard.press('Tab');
      await page.keyboard.press(' ');
      const list = page.getByRole('listbox');
      expect(await dispatchKey(list, { key: 'End', altKey: true, shiftKey: true })).toBe(false);
      await expect.poll(() => values(page)).toEqual(['apple']);
      await page.keyboard.press('Control+Shift+End');
      await expect.poll(() => values(page)).toEqual(['apple', 'banana', 'cherry', 'elderberry']);
    });

    test('Shift+click on a list that is not focused yet selects only the clicked option', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${FIVE}</empty-tortilla-listbox>`,
      );
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      // The pointer focus does not seed the cursor (only a keyboard focus does), so there is no
      // anchor at the first option for the range to run from.
      await options.nth(2).click({ modifiers: ['Shift'] });
      await expect.poll(() => values(page)).toEqual(['cherry']);
      await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toBeFocused();
    });

    test('Shift+click selects the range from the last plain click', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" multiple>${FIVE}</empty-tortilla-listbox>`,
      );
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await options.nth(1).click();
      await options.nth(4).click({ modifiers: ['Shift'] });
      await expect.poll(() => values(page)).toEqual(['banana', 'cherry', 'elderberry']);
      // The browser's text selection did not extend with the range.
      expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('');
      await expect(page.locator('[data-empty-tortilla-component-name="listbox"]')).toBeFocused();
    });

    test('a range covers the options a virtualised list has not rendered', async ({ page }) => {
      await setContent(
        page,
        `<style>[data-empty-tortilla-component-name="listbox"]{height:120px;overflow:auto;margin:0;padding:0}
         [data-part="option"]{height:24px;box-sizing:border-box}</style>
         <empty-tortilla-listbox aria-label="Numbers" multiple virtualize option-height="24"></empty-tortilla-listbox>`,
      );
      await page.locator('empty-tortilla-listbox').evaluate((el: any) => {
        el.options = Array.from({ length: 200 }, (_, i) => ({
          value: `n${i}`,
          label: `Item ${i}`,
        }));
      });
      await expect(page.locator('[data-part="option"]')).not.toHaveCount(200);
      // Focus lands the cursor (and the anchor) on the first option.
      await page.locator('[data-empty-tortilla-component-name="listbox"]').focus();
      await page.keyboard.press('Shift+End');
      await expect.poll(async () => (await values(page)).length).toBe(200);
      await expect(page.locator('[data-part="option"]').last()).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  });

  test.describe('selectionFollowsFocus / cursor placement', () => {
    test('focusing places the cursor on the first option without committing', async ({ page }) => {
      // Not unit-testable: mock-doc fires no focus handler at all (verified for el.focus(),
      // FocusEvent dispatch and plain Event dispatch), so this lives here.
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" selection-follows-focus="false">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');

      await page.locator('[role="listbox"]').focus();
      await expect(options.nth(0)).toHaveAttribute('data-state', /active/);
      // A cursor is not a selection: nothing committed, nothing emitted.
      await expect(options.nth(0)).toHaveAttribute('aria-selected', 'false');
      expect(await getEvents()).toEqual([]);
    });

    test('focusing places the cursor on the selected option when there is one', async ({
      page,
    }) => {
      // selection-follows-focus="false" is load-bearing here, not decoration: without it this
      // listbox is in default mode, where `_rebuildOptions()` already seeds the cursor from
      // `value` on its own — the assertion would then pass whether or not the focus handler
      // exists at all, testing nothing.
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" value="cherry" selection-follows-focus="false">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      await page.locator('[role="listbox"]').focus();
      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await expect(options.nth(2)).toHaveAttribute('data-state', /active/);
    });

    test('selectionFollowsFocus=false: arrow keys move the cursor but never commit', async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" selection-follows-focus="false">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
      const listbox = page.locator('[role="listbox"]');
      await listbox.focus();
      await expect(listbox).toBeFocused();
      await page.keyboard.press('ArrowDown');

      const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
      await expect(options.nth(1)).toHaveAttribute('data-state', /active/);
      await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
      expect(await getEvents()).toEqual([]);

      // Enter is what actually commits.
      await page.keyboard.press('Enter');
      await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
      expect(await getEvents()).toEqual(['banana']);
    });

    test('default mode: focus alone commits nothing, and only lends the first option the cursor', async ({
      page,
    }) => {
      // In the default mode the cursor IS the selection, so focus must not commit a value and
      // emit merely because the user tabbed through the control. The first option is the
      // active descendant all the same (a reader needs a focused option to hand over the
      // arrow keys), unselected.
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
      const listbox = page.locator('[role="listbox"]');
      await listbox.focus();
      await expect(listbox).toBeFocused();

      await expect(page.locator('[data-state~="active"]')).toHaveCount(1);
      await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
      expect(await getEvents()).toEqual([]);

      // ...and ArrowDown moves on from it, to the second option, which it commits (Space or
      // ArrowUp picks the first).
      await page.keyboard.press('ArrowDown');
      await expect(
        page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(1),
      ).toHaveAttribute('aria-selected', 'true');
      expect(await getEvents()).toEqual(['banana']);
    });
  });

  test.describe('virtualisation (virtualize, data mode)', () => {
    const mount = async (page: import('@playwright/test').Page, extra = '') => {
      await setContent(
        page,
        `<style>
          [data-empty-tortilla-component-name="listbox"] { height: 240px; overflow-y: auto; }
          [data-part="option"], [data-part="group"] { box-sizing: border-box; height: 30px; line-height: 30px; }
        </style>
        <empty-tortilla-listbox aria-label="Cities" virtualize option-height="30" overscan="4" ${extra}></empty-tortilla-listbox>`,
      );
      await page.locator('empty-tortilla-listbox').evaluate((el: any) => {
        el.options = Array.from({ length: 5000 }, (_, i) => ({
          value: `c${i}`,
          label: `City ${i}`,
        }));
      });
      // The window renders a frame after `options` is set, and with it the spacer that gives
      // the list its scroll height. A test that scrolled before that was clamped to the top.
      await expect(page.locator('[data-part="option"]').first()).toBeAttached();
    };

    test('renders only the visible window plus overscan, with the real set size', async ({
      page,
    }) => {
      await mount(page);
      const options = page.locator('[data-part="option"]');
      // 240 px / 30 px = 8 rows, plus 4 of overscan below (none above at the top).
      await expect.poll(async () => options.count()).toBeLessThanOrEqual(8 + 2 * 4);
      await expect(options.first()).toHaveAttribute('aria-setsize', '5000');
      await expect(options.first()).toHaveAttribute('aria-posinset', '1');
      await expect(page.locator('[data-part="spacer"]')).toHaveCount(1);
      const scrollHeight = await page
        .locator('[data-empty-tortilla-component-name="listbox"]')
        .evaluate((el) => el.scrollHeight);
      expect(scrollHeight).toBeGreaterThanOrEqual(5000 * 30 - 30);
    });

    test('scrolling reveals later options; End keeps the active option rendered', async ({
      page,
    }) => {
      await mount(page);
      const ul = page.locator('[data-empty-tortilla-component-name="listbox"]');
      await ul.evaluate((el) => {
        el.scrollTop = 3000 * 30;
      });
      await expect(page.locator('[data-part="option"][aria-posinset="3001"]')).toBeVisible();
      await expect(page.locator('[data-part="option"][aria-posinset="1"]')).toHaveCount(0);
      await page.keyboard.press('Tab');
      await page.keyboard.press('End');
      const last = page.locator('[data-part="option"][aria-posinset="5000"]');
      await expect(last).toHaveAttribute('aria-selected', 'true');
      await expect(last).toBeInViewport();
    });

    test('axe audit passes with a virtualised list', async ({ page }) => {
      await mount(page);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test.describe('orientation and grid layout', () => {
    const NINE = Array.from(
      { length: 9 },
      (_, i) =>
        `<empty-tortilla-listbox-option value="o${i}" label="Option ${String.fromCharCode(65 + i)}"></empty-tortilla-listbox-option>`,
    ).join('');

    test('horizontal: ArrowRight/ArrowLeft move, aria-orientation is set', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Size" orientation="horizontal">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      const list = page.getByRole('listbox');
      await expect(list).toHaveAttribute('aria-orientation', 'horizontal');
      await list.focus();
      // The cursor is on Apple (lent on focus): two steps on, one back.
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await page.keyboard.press('ArrowLeft');
      await expect(page.getByRole('option', { name: 'Banana' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    test('grid: ArrowDown moves one CSS-grid row, measured when `columns` is unset', async ({
      page,
    }) => {
      await setContent(
        page,
        `<style>.g [role=listbox]{display:grid;grid-template-columns:repeat(3,80px);list-style:none;padding:0}</style>
        <div class="g"><empty-tortilla-listbox aria-label="Grid" layout="grid">${NINE}</empty-tortilla-listbox></div>`,
      );
      const list = page.getByRole('listbox');
      await list.focus();
      await page.keyboard.press('Home');
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { name: 'Option D' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { name: 'Option H' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect((await runAxe(page)).violations).toEqual([]);
    });

    test('PageDown/PageUp jump to the last/first option', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
      );
      await page.getByRole('listbox').focus();
      await page.keyboard.press('PageDown');
      await expect(page.getByRole('option', { name: 'Cherry' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await page.keyboard.press('PageUp');
      await expect(page.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  });
});

test.describe('empty-tortilla-listbox after a DOM move', () => {
  test('an option appended after the move is registered and reachable with End', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit">${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await moveElement(page, 'empty-tortilla-listbox');
    await page.locator('empty-tortilla-listbox').evaluate((el) => {
      const o = document.createElement('empty-tortilla-listbox-option');
      o.setAttribute('value', 'date');
      o.setAttribute('label', 'Date');
      el.appendChild(o);
    });
    const date = page.getByRole('option', { name: 'Date' });
    await expect(date).toHaveAttribute('aria-selected', 'false');
    expect(await date.getAttribute('id')).toBeTruthy();
    await page.locator('[data-empty-tortilla-component-name="listbox"]').focus();
    await page.keyboard.press('End');
    await expect(date).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('empty-tortilla-listbox — multiple: cursor on focus', () => {
  test('focusing an empty multiple listbox puts the cursor on the first option, selecting nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" multiple>
        <empty-tortilla-listbox-option value="x" label="Xylo" disabled></empty-tortilla-listbox-option>
        ${THREE_OPTIONS}
      </empty-tortilla-listbox>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaListboxChange');
    const list = page.locator('[role="listbox"]');
    await page.keyboard.press('Tab');
    await expect(list).toBeFocused();
    const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
    // The first *enabled* option.
    const id = await list.getAttribute('aria-activedescendant');
    expect(id).toBe(await options.nth(1).getAttribute('id'));
    await expect(options.nth(1)).toHaveAttribute('data-state', 'active');
    expect(await list.evaluate((el: any) => el.closest('empty-tortilla-listbox').value)).toEqual(
      [],
    );
    expect(await getEvents()).toEqual([]);
    // Space now acts on it.
    await page.keyboard.press(' ');
    await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
  });

  test('with values set, focus lands on the first selected option', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.locator('empty-tortilla-listbox').evaluate((el: any) => {
      el.value = ['cherry', 'banana'];
    });
    await page.locator('[role="listbox"]').focus();
    const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
    await expect(options.nth(1)).toHaveAttribute('data-state', /active/);
  });

  // The focus a click gives the list must not seed (and scroll to) the first option: the list
  // would jump between mousedown and mouseup and the click would miss its option.
  const THIRTY = Array.from(
    { length: 30 },
    (_, i) =>
      `<empty-tortilla-listbox-option value="o${i}" label="Option ${i}"></empty-tortilla-listbox-option>`,
  ).join('');
  for (const mode of ['multiple', 'selection-follows-focus="false"']) {
    test(`a click on a lower option of a scrolled, unfocused list picks it and keeps the scroll (${mode})`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<style>[role=listbox]{display:block;max-height:120px;overflow:auto}</style>
        <empty-tortilla-listbox aria-label="Many" ${mode}>${THIRTY}</empty-tortilla-listbox>`,
      );
      const list = page.locator('[role="listbox"]');
      await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
      const before = await list.evaluate((el) => el.scrollTop);
      expect(before).toBeGreaterThan(0);
      const option = page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(28);
      await option.click();
      await expect(list).toBeFocused();
      expect(await list.evaluate((el) => el.scrollTop)).toBe(before);
      await expect(option).toHaveAttribute('data-state', /\bactive\b/);
      if (mode === 'multiple') {
        expect(
          await page.locator('empty-tortilla-listbox').evaluate((el: any) => el.value),
        ).toEqual(['o28']);
      }
    });
  }

  test('a click on a multiple list taller than the viewport does not scroll the page', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 400 });
    await setContent(
      page,
      `<empty-tortilla-listbox aria-label="Many" multiple>${THIRTY}</empty-tortilla-listbox>`,
    );
    const option = page.locator('[data-empty-tortilla-component-name="listbox-option"]').nth(25);
    await option.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(0);
    await option.click();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    expect(await page.locator('empty-tortilla-listbox').evaluate((el: any) => el.value)).toEqual([
      'o25',
    ]);
  });

  test('a press that never focused the list does not stop a later keyboard focus from seeding', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button>Before</button>
      <empty-tortilla-listbox aria-label="Fruit" multiple>${THREE_OPTIONS}</empty-tortilla-listbox>`,
    );
    await page.getByRole('button', { name: 'Before' }).focus();
    // A synthetic mousedown has no focus default action, like a press a consumer cancelled.
    await page
      .locator('[role="listbox"]')
      .evaluate((el) => el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
    await nextFrame(page);
    await page.keyboard.press('Tab');
    const options = page.locator('[data-empty-tortilla-component-name="listbox-option"]');
    await expect(options.nth(0)).toHaveAttribute('data-state', 'active');
  });
});

test.describe('empty-tortilla-listbox — active option after the list shrinks', () => {
  const FOUR = `${THREE_OPTIONS}
    <empty-tortilla-listbox-option value="durian" label="Durian"></empty-tortilla-listbox-option>`;
  const activeResolves = (page: import('@playwright/test').Page) =>
    page.locator('[role="listbox"]').evaluate((el) => {
      const id = el.getAttribute('aria-activedescendant');
      return id === null || document.getElementById(id) !== null;
    });

  for (const multiple of [false, true]) {
    test(`removing the active trailing options leaves no dangling aria-activedescendant${multiple ? ' (multiple)' : ''}`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-listbox aria-label="Fruit" ${multiple ? 'multiple' : ''}>${FOUR}</empty-tortilla-listbox>`,
      );
      await page.locator('[role="listbox"]').focus();
      await page.keyboard.press('End');
      await expect(page.locator('[role="listbox"]')).toHaveAttribute(
        'aria-activedescendant',
        /-option-3$/,
      );
      await page.locator('empty-tortilla-listbox').evaluate((el) => {
        const opts = el.querySelectorAll('empty-tortilla-listbox-option');
        opts[3].remove();
        opts[2].remove();
      });
      await expect.poll(() => activeResolves(page)).toBe(true);
    });
  }

  test('data-driven options: shrinking `options` leaves no dangling aria-activedescendant', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-listbox aria-label="Fruit"></empty-tortilla-listbox>`);
    await page.locator('empty-tortilla-listbox').evaluate((el: any) => {
      el.options = ['a', 'b', 'c', 'd'].map((v) => ({ value: v, label: v.toUpperCase() }));
    });
    await page.locator('[role="listbox"]').focus();
    await page.keyboard.press('End');
    await page.locator('empty-tortilla-listbox').evaluate((el: any) => {
      el.options = [{ value: 'a', label: 'A' }];
    });
    await expect.poll(() => activeResolves(page)).toBe(true);
  });
});
