import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';
import { dispatchKey, nextFrame } from '../../../e2e-keys';

const BASIC = `
<empty-tortilla-combobox id="cb" label="Fruit" placeholder="Choose a fruit">
  <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
</empty-tortilla-combobox>
`;

test.describe('empty-tortilla-combobox', { tag: '@mobile' }, () => {
  test('input has role="combobox"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="input"]')).toHaveAttribute('role', 'combobox');
  });

  test('listbox is hidden by default', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('clicking the input opens the listbox', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').click();
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
  });

  test('clicking the trigger button opens the listbox', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
  });

  test('input has aria-expanded="true" when open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').click();
    await expect(page.locator('[data-part="input"]')).toHaveAttribute('aria-expanded', 'true');
  });

  test('clicking an option selects it and closes the listbox', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    await page.locator('[data-part="input"]').click();
    await page.locator('[data-part="option"]').filter({ hasText: 'Banana' }).click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('banana');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('selected option shows in the input', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').click();
    await page.locator('[data-part="option"]').filter({ hasText: 'Cherry' }).click();
    await expect(page.locator('[data-part="input"]')).toHaveValue('Cherry');
  });

  test('ArrowDown opens the listbox and highlights first option', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').press('ArrowDown');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
    await expect(page.locator('[data-part="option"]').first()).toHaveAttribute(
      'data-state',
      'active',
    );
  });

  test('ArrowDown / ArrowUp navigate between options', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').press('ArrowDown');
    await page.locator('[data-part="input"]').press('ArrowDown');
    // Banana (index 1) should now be highlighted
    const bananaOption = page.locator('[data-part="option"]').nth(1);
    await expect(bananaOption).toHaveAttribute('data-state', 'active');
    await page.locator('[data-part="input"]').press('ArrowUp');
    // Back to Apple (index 0)
    await expect(page.locator('[data-part="option"]').first()).toHaveAttribute(
      'data-state',
      'active',
    );
  });

  test('Enter selects the highlighted option', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    await page.locator('[data-part="input"]').press('ArrowDown');
    await page.locator('[data-part="input"]').press('ArrowDown');
    await page.locator('[data-part="input"]').press('Enter');
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('banana');
  });

  test('Escape closes the listbox', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').click();
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
    await page.locator('[data-part="input"]').press('Escape');
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('typing filters the options', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').fill('an');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await expect(page.locator('[data-part="option"]')).toContainText('Banana');
  });

  test('no options shows empty state', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').fill('xyz');
    await expect(page.locator('[data-part="empty"]')).toBeVisible();
    await expect(page.locator('[data-part="option"]')).toHaveCount(0);
  });

  test('emits emptyTortillaComboboxInputChange on input', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxInputChange');
    await page.locator('[data-part="input"]').fill('ba');
    const events = await getEvents();
    expect(events.length).toBeGreaterThan(0);
    expect((events[events.length - 1] as any).value).toBe('ba');
  });

  test('clicking outside closes the listbox', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').click();
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
  });

  test('disabled combobox input is disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" disabled>
        <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    );
    await expect(page.locator('[data-part="input"]')).toBeDisabled();
  });

  test('aria-activedescendant tracks highlighted option', async ({ page }) => {
    await setContent(page, BASIC);
    const input = page.locator('[data-part="input"]');
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
    const activeId = await input.getAttribute('aria-activedescendant');
    await expect(page.locator(`#${activeId}`)).toBeVisible();
  });

  test('async filter mode — filterMode="none" shows all options regardless of input', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" filter-mode="none">
        <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
        <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    );
    await page.locator('[data-part="input"]').fill('xyz');
    // All options still shown when filterMode is none
    await expect(page.locator('[data-part="option"]')).toHaveCount(2);
  });

  test('fuzzy filterMode matches a scattered-but-ordered query, ranked by score', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox id="cb" label="Fruit" filter-mode="fuzzy">
        <empty-tortilla-combobox-option value="os" label="Open Settings"></empty-tortilla-combobox-option>
        <empty-tortilla-combobox-option value="op" label="Open Panel"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    );
    await page.locator('[data-part="input"]').fill('opst');
    const options = page.locator('[data-part="option"]');
    await expect(options).toHaveCount(1);
    await expect(options).toContainText('Open Settings');
  });

  test('setting filterMode to a custom function is honored', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('#cb').evaluate((el: any) => {
      el.filterMode = (option: any, query: string) => option.value === 'cherry' && query === 'x';
    });
    await page.locator('[data-part="input"]').fill('x');
    const options = page.locator('[data-part="option"]');
    await expect(options).toHaveCount(1);
    await expect(options).toContainText('Cherry');
  });

  test('setting filterMode to a mixed array (built-in mode + custom function) is honored', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    await page.locator('#cb').evaluate((el: any) => {
      el.filterMode = [
        'startsWith',
        (option: any, query: string) => option.value === 'cherry' && query === 'zzz',
      ];
    });
    await page.locator('[data-part="input"]').fill('b'); // matches Banana via startsWith
    let options = page.locator('[data-part="option"]');
    await expect(options).toHaveCount(1);
    await expect(options).toContainText('Banana');

    await page.locator('[data-part="input"]').fill('zzz'); // matches Cherry only via custom fn
    options = page.locator('[data-part="option"]');
    await expect(options).toHaveCount(1);
    await expect(options).toContainText('Cherry');
  });

  test('multiTerm requires every space-separated term to match', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" multi-term>
        <empty-tortilla-combobox-option value="os" label="Open Settings"></empty-tortilla-combobox-option>
        <empty-tortilla-combobox-option value="op" label="Open Panel"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    );
    await page.locator('[data-part="input"]').fill('settings open');
    const options = page.locator('[data-part="option"]');
    await expect(options).toHaveCount(1);
    await expect(options).toContainText('Open Settings');
  });

  test('keyboard nav lands on the correct option after a fuzzy re-filter', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" filter-mode="fuzzy">
        <empty-tortilla-combobox-option value="os" label="Open Settings"></empty-tortilla-combobox-option>
        <empty-tortilla-combobox-option value="op" label="Open Panel"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.fill('opst');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /.+/);
    const activeId = await input.getAttribute('aria-activedescendant');
    await expect(page.locator(`#${activeId}`)).toContainText('Open Settings');
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('[data-part="input"]').click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ──────────────────────────────────────────────────────

  const BASE_STYLE = `
    <style>
      body { padding: 16px; font-family: sans-serif; }
      [data-empty-tortilla-component-name="combobox"] { position: relative; display: inline-flex; flex-direction: column; gap: 4px; width: 260px; }
      empty-tortilla-label [data-empty-tortilla-component-name="label"] { font-size: 14px; font-weight: 500; color: #374151; }
      [data-part="input-wrapper"] { display: flex; border: 1px solid #d1d5db; border-radius: 6px;
        background: #fff; overflow: hidden; }
      [data-part="input"] { flex: 1; padding: 8px 10px; border: none; outline: none;
        font-size: 14px; background: transparent; }
      [data-part="trigger-button"], [data-part="clear-button"] {
        padding: 0 10px; border: none; background: none; cursor: pointer; color: #6b7280; }
      /* The chevron only marks its state (data-open); turning it over is the consumer's styling. */
      [data-part="chevron"][data-open] { transform: rotate(180deg); }
      [data-part="listbox"] [data-part="panel"] { background: #fff; border: 1px solid #d1d5db;
        border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,.1);
        list-style: none; margin: 0; padding: 4px 0; min-width: 100%; }
      [data-part="listbox"] ul { list-style: none; margin: 0; padding: 0; }
      [data-part="option"] { padding: 8px 12px; font-size: 14px; cursor: pointer; }
      [data-part="option"][data-state="active"] { background: #f3f4f6; }
      [data-part="option"][data-state="selected"] { font-weight: 600; color: #4f46e5; }
      [data-part="helper"] { font-size: 12px; color: #6b7280; }
      [data-part="error"] { font-size: 12px; color: #dc2626; }
      [data-part="empty"] { padding: 8px 12px; font-size: 14px; color: #9ca3af; }
    </style>
  `;

  test('visual: combobox-closed', async ({ page }) => {
    await setContent(page, `${BASE_STYLE}${BASIC}`);
    await expect(page).toHaveScreenshot('combobox-closed.png');
  });

  test('visual: combobox-open', async ({ page }) => {
    await setContent(page, `${BASE_STYLE}${BASIC}`);
    await page.locator('[data-part="input"]').click();
    await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
    await expect(page).toHaveScreenshot('combobox-open.png');
  });

  test('visual: combobox-filtered', async ({ page }) => {
    await setContent(page, `${BASE_STYLE}${BASIC}`);
    await page.locator('[data-part="input"]').fill('an');
    await expect(page.locator('[data-part="option"]')).toHaveCount(1);
    await expect(page).toHaveScreenshot('combobox-filtered.png');
  });

  test('visual: combobox-empty-state', async ({ page }) => {
    await setContent(page, `${BASE_STYLE}${BASIC}`);
    await page.locator('[data-part="input"]').fill('xyz');
    await expect(page).toHaveScreenshot('combobox-empty-state.png');
  });

  test('visual: combobox-disabled', async ({ page }) => {
    await setContent(
      page,
      `${BASE_STYLE}
      <empty-tortilla-combobox label="Fruit" placeholder="Choose a fruit" disabled>
        <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
      </empty-tortilla-combobox>`,
    );
    await expect(page).toHaveScreenshot('combobox-disabled.png');
  });

  test.describe('multiple, groups, loading and match highlight', () => {
    const MULTI = BASIC.replace('id="cb"', 'id="cb" multiple');

    test('multiple: clicks toggle options, the list stays open, chips remove values', async ({
      page,
    }) => {
      await setContent(page, MULTI);
      const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxChange');
      await page.locator('[data-part="input"]').click();
      await page.locator('[data-part="option"]').filter({ hasText: 'Apple' }).click();
      await page.locator('[data-part="option"]').filter({ hasText: 'Cherry' }).click();
      await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
      await expect(page.locator('[data-part="chip"]')).toHaveCount(2);
      await expect(page.locator('[data-part="input"]')).toBeFocused();
      const events = (await getEvents()) as string[][];
      expect(events[events.length - 1]).toEqual(['apple', 'cherry']);
      await page.getByRole('button', { name: 'Remove Apple' }).click();
      await expect(page.locator('[data-part="chip"]')).toHaveCount(1);
      await page.locator('[data-part="input"]').focus();
      await page.keyboard.press('Backspace');
      await expect(page.locator('[data-part="chip"]')).toHaveCount(0);
    });

    test('creatable: the create row is last, a click adds the text, announces it and marks the chip', async ({
      page,
    }) => {
      await setContent(
        page,
        `<form id="f">${MULTI.replace('multiple', 'multiple allow-custom-value name="fruit"')}</form>`,
      );
      const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxChange');
      const input = page.locator('[data-part="input"]');
      await input.click();
      await input.pressSequentially('an');
      const rows = page.locator('[data-part="option"]');
      await expect(rows).toHaveText(['Banana', '+ Create “an”']);
      await input.fill('Kiwi');
      const create = page.getByRole('option', { name: 'Create “Kiwi”' });
      await expect(create.locator('[data-part="create-label"]')).toBeVisible();
      await create.click();
      await expect(page.locator('[data-part="chip"][data-custom="true"]')).toHaveCount(1);
      await expect(page.getByRole('button', { name: 'Remove Kiwi' })).toBeVisible();
      await expect(page.locator('[data-part="announcer"] [data-lane="polite"] > div')).toHaveText([
        'Kiwi created',
      ]);
      await expect(input).toHaveValue('');
      await expect(input).toBeFocused();
      const events = (await getEvents()) as string[][];
      expect(events[events.length - 1]).toEqual(['Kiwi']);
      expect(
        await page.evaluate(() =>
          new FormData(document.querySelector('form') as HTMLFormElement).getAll('fruit'),
        ),
      ).toEqual(['Kiwi']);
      // Text that names an option offers nothing to create; Enter adds the option.
      await input.pressSequentially('CHERRY');
      await expect(page.getByRole('option', { name: /Create/ })).toHaveCount(0);
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-part="chip"]')).toHaveCount(2);
      await expect(page.locator('[data-part="chip"]:not([data-custom])')).toHaveCount(1);
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });

    test('openOnFocus opens on Tab, and Tab out takes the highlighted option', async ({ page }) => {
      await setContent(
        page,
        `<button>before</button>${BASIC.replace('id="cb"', 'id="cb" open-on-focus')}<button>after</button>`,
      );
      await page.getByRole('button', { name: 'before' }).focus();
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-part="input"]')).toHaveValue('Banana');
      await expect(page.getByRole('button', { name: 'after' })).toBeFocused();
    });

    test('the trigger closes the list without openOnFocus reopening it', async ({ page }) => {
      await setContent(page, BASIC.replace('id="cb"', 'id="cb" open-on-focus'));
      await page.locator('[data-part="input"]').click();
      await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
      await page.locator('[data-part="trigger-button"]').click();
      await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeHidden();
    });

    test('groups and highlight pass axe while open', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-combobox label="Food" highlight-matches>
          <empty-tortilla-combobox-option value="apple" label="Apple" group="Fruit"></empty-tortilla-combobox-option>
          <empty-tortilla-combobox-option value="leek" label="Leek" group="Vegetables"></empty-tortilla-combobox-option>
        </empty-tortilla-combobox>`,
      );
      await page.locator('[data-part="input"]').fill('e');
      await expect(page.getByRole('group', { name: 'Vegetables' })).toBeVisible();
      await expect(page.locator('mark[data-part="match"]').first()).toHaveText('e');
      const results = await runAxe(page);
      expect(results.violations).toEqual([]);
    });
  });
  test.describe('keys that are not the combobox’s', () => {
    for (const composing of ['ime', 'safari'] as const) {
      test(`arrows and Enter while an IME composes (${composing}) are left to it`, async ({
        page,
      }) => {
        await setContent(page, BASIC.replace('id="cb"', 'id="cb" allow-custom-value'));
        const getChanges = await spyOnEvent(page, 'emptyTortillaComboboxChange');
        const input = page.locator('[data-part="input"]');
        await input.click();
        await input.pressSequentially('ban');
        await page.keyboard.press('ArrowDown');
        await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/);
        const active = await input.getAttribute('aria-activedescendant');
        expect(await dispatchKey(input, { key: 'ArrowDown', composing })).toBe(false);
        expect(await dispatchKey(input, { key: 'Enter', composing })).toBe(false);
        await nextFrame(page);
        expect(await input.getAttribute('aria-activedescendant')).toBe(active);
        await expect(input).toHaveValue('ban');
        await expect(page.locator('[data-part="listbox"] [data-part="panel"]')).toBeVisible();
        expect(await getChanges()).toEqual([]);
        // The plain Enter after the composition still picks the option.
        await page.keyboard.press('Enter');
        await expect(input).toHaveValue('Banana');
      });
    }

    test('Ctrl/Meta + arrows and Ctrl+Enter are left to the input; Alt+ArrowDown opens', async ({
      page,
    }) => {
      await setContent(page, BASIC);
      const input = page.locator('[data-part="input"]');
      const panel = page.locator('[data-part="listbox"] [data-part="panel"]');
      await input.focus();
      expect(await dispatchKey(input, { key: 'ArrowDown', metaKey: true })).toBe(false);
      expect(await dispatchKey(input, { key: 'ArrowDown', ctrlKey: true })).toBe(false);
      await expect(panel).toBeHidden();
      await page.keyboard.press('Alt+ArrowDown');
      await expect(panel).toBeVisible();
      await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/);
      const active = await input.getAttribute('aria-activedescendant');
      expect(await dispatchKey(input, { key: 'ArrowDown', ctrlKey: true })).toBe(false);
      expect(await dispatchKey(input, { key: 'PageDown', metaKey: true })).toBe(false);
      expect(await dispatchKey(input, { key: 'Enter', ctrlKey: true })).toBe(false);
      await nextFrame(page);
      expect(await input.getAttribute('aria-activedescendant')).toBe(active);
      await expect(input).toHaveValue('');
    });
  });
});

test.describe('empty-tortilla-combobox after a DOM move', () => {
  test('an option appended after the move appears in the list', async ({ page }) => {
    await setContent(page, BASIC);
    await moveElement(page, 'empty-tortilla-combobox');
    await page.locator('empty-tortilla-combobox').evaluate((el) => {
      const o = document.createElement('empty-tortilla-combobox-option');
      o.setAttribute('value', 'date');
      o.setAttribute('label', 'Date');
      el.appendChild(o);
    });
    await page.locator('[data-part="input"]').click();
    await expect(page.getByRole('option', { name: 'Date' })).toBeVisible();
    await expect(page.getByRole('option')).toHaveText(['Apple', 'Banana', 'Cherry', 'Date']);
  });
});

test.describe('empty-tortilla-combobox — locked state, Escape, focus, announcements', () => {
  const OPTS = `
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>`;
  const panel = (page: import('@playwright/test').Page) =>
    page.locator('[data-part="listbox"] [data-part="panel"]');
  const value = (page: import('@playwright/test').Page) =>
    page.locator('empty-tortilla-combobox').evaluate((el: any) => el.value);

  test('a real click on the clear button of a disabled combobox changes nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" disabled clearable value="banana">${OPTS}</empty-tortilla-combobox>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    const btn = page.locator('[data-part="clear-button"]');
    await expect(btn).toBeDisabled();
    await btn.click({ force: true });
    await nextFrame(page);
    expect(await value(page)).toBe('banana');
    expect(await getEvents()).toEqual([]);
  });

  test('Escape on a closed, empty combobox is left alone: not prevented, no change, silent', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit">${OPTS}</empty-tortilla-combobox>`,
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    const input = page.locator('[data-part="input"]');
    await input.focus();
    expect(await dispatchKey(input, { key: 'Escape' })).toBe(false);
    await nextFrame(page);
    expect(await getEvents()).toEqual([]);
    // negative check: past the pick's settle, nothing was said
    await page.waitForTimeout(600);
    await expect(page.locator('[data-part="announcer"] [data-lane] > div')).toHaveCount(0);
  });

  test('inside a dialog: the first Escape clears the value, the second closes the dialog', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dialog heading="Pick" default-open>
        <empty-tortilla-combobox label="Fruit" value="banana">${OPTS}</empty-tortilla-combobox>
      </empty-tortilla-dialog>`,
    );
    const input = page.locator('[data-part="input"]');
    await expect(input).toHaveValue('Banana');
    await input.focus();
    await page.keyboard.press('Escape');
    await expect(input).toHaveValue('');
    await expect(
      page.locator('[data-empty-tortilla-component-name="dialog"] [data-part="panel"]').first(),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('a query that matches nothing announces the empty text', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" empty-text="Nothing found">${OPTS}</empty-tortilla-combobox>`,
    );
    await page.locator('[data-part="input"]').fill('zzz');
    await expect(page.locator('[data-part="announcer"] [data-lane="polite"] > div')).toHaveText([
      'Nothing found',
    ]);
  });

  test('typing says the number of results once it pauses, each time as one whole entry', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit">${OPTS}</empty-tortilla-combobox>`,
    );
    const input = page.locator('[data-part="input"]');
    const lane = page.locator('[data-part="announcer"] [data-lane="polite"]');
    // Every mutation of the lane: each must add one complete entry, nothing else.
    await lane.evaluate((el) => {
      (window as any).__added = [];
      new MutationObserver((records) => {
        for (const r of records)
          for (const n of Array.from(r.addedNodes)) (window as any).__added.push(n.textContent);
        if (records.some((r) => r.type === 'characterData')) (window as any).__added.push('!');
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
    await input.click();
    await input.pressSequentially('an', { delay: 50 });
    const shown = await page.locator('[data-part="option"]').count();
    const count = `${shown} result${shown === 1 ? '' : 's'}`;
    await expect(lane.locator('> div')).toHaveText([count]);
    expect(await page.evaluate(() => (window as any).__added)).toEqual([count]);
  });

  test('Enter on an option: the input shows it at once, "… selected" is said a moment later', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit">${OPTS}</empty-tortilla-combobox>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /option-0$/);
    const label = await page.locator('[data-part="option"]').first().textContent();
    const entries = page.locator('[data-part="announcer"] [data-lane="polite"] > div');
    await page.keyboard.press('Enter');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).toHaveValue(label!);
    // Not while the reader presents the input again (that would drop it): a moment later.
    expect(await entries.count()).toBe(0);
    await expect(entries).toHaveText([`${label} selected`]);
  });

  test('loading toggled twice while open is announced twice, each a whole entry', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="City" filter-mode="none">${OPTS}</empty-tortilla-combobox>`,
    );
    await page.locator('[data-part="input"]').click();
    await expect(panel(page)).toBeVisible();
    const cb = page.locator('empty-tortilla-combobox');
    for (const loading of [true, false, true, false]) {
      await cb.evaluate((el: any, l) => (el.loading = l), loading);
      await nextFrame(page);
    }
    await expect(page.locator('[data-part="announcer"] [data-lane="polite"] > div')).toHaveText([
      'Loading…',
      'Loading…',
    ]);
  });

  test('an async query that comes back empty says the empty state once', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Airport" filter-mode="none" empty-text="No airport matches" loading-text="Searching airports…"></empty-tortilla-combobox>`,
    );
    const cb = page.locator('empty-tortilla-combobox');
    const input = page.locator('[data-part="input"]');
    // Every entry added to the lane (entries leave it after a few seconds; additions are kept).
    await page.locator('[data-part="announcer"] [data-lane="polite"]').evaluate((el) => {
      const added: string[] = ((window as any).__added = []);
      new MutationObserver((records) => {
        for (const r of records)
          for (const n of Array.from(r.addedNodes)) added.push(n.textContent ?? '');
      }).observe(el, { childList: true });
    });
    const added = () => page.evaluate(() => (window as any).__added as string[]);
    await input.click();
    await input.pressSequentially('ap');
    await cb.evaluate((el: any) => (el.loading = true));
    await expect.poll(added).toEqual(['Searching airports…']);
    // The typing pause passes while the fetch is in flight; then the response, empty.
    await page.waitForTimeout(700);
    await cb.evaluate((el: any) => {
      el.options = [];
      el.loading = false;
    });
    await expect.poll(added).toEqual(['Searching airports…', 'No airport matches']);
    // negative check: past the status's settle, nothing more was said
    await page.waitForTimeout(800);
    expect(await added()).toEqual(['Searching airports…', 'No airport matches']);
  });

  test('an option label and disabled set as properties reach the open list', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit">${OPTS}</empty-tortilla-combobox>`,
    );
    await page
      .locator('empty-tortilla-combobox-option')
      .first()
      .evaluate((el: any) => {
        el.label = 'Apfel';
        el.disabled = true;
      });
    await page.locator('[data-part="input"]').click();
    const first = page.locator('[data-part="option"]').first();
    await expect(first).toHaveText('Apfel');
    await expect(first).toHaveAttribute('aria-disabled', 'true');
  });

  test(
    'the list closes when focus is moved away by script',
    { tag: '@mobile' },
    async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-combobox label="Fruit">${OPTS}</empty-tortilla-combobox><input id="other" aria-label="Other" />`,
      );
      const input = page.locator('[data-part="input"]');
      await input.click();
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await page.locator('#other').evaluate((el: HTMLElement) => el.focus());
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(panel(page)).toBeHidden();
    },
  );

  for (const free of [false, true]) {
    test(`the trigger button toggles the list open and closed${free ? ' (allow-custom-value)' : ''}`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-combobox label="Fruit" ${free ? 'allow-custom-value' : ''}>${OPTS}</empty-tortilla-combobox>`,
      );
      const input = page.locator('[data-part="input"]');
      const trigger = page.locator('[data-part="trigger-button"]');
      await trigger.click();
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await expect(input).toBeFocused();
      await trigger.click();
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      // ...and an option click still selects.
      await trigger.click();
      await page.locator('[data-part="option"]').filter({ hasText: 'Cherry' }).click();
      await expect(input).toHaveValue('Cherry');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
    });
  }

  test('ArrowDown with a disabled first option lands on the first enabled one; Enter picks it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit">
        <empty-tortilla-combobox-option value="x" label="Xylo" disabled></empty-tortilla-combobox-option>
        ${OPTS}
      </empty-tortilla-combobox>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', /option-1$/);
    await input.press('Enter');
    await expect(input).toHaveValue('Apple');
  });

  test('ArrowDown on a read-only combobox sets no active descendant', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-combobox label="Fruit" readonly>${OPTS}</empty-tortilla-combobox>`,
    );
    const input = page.locator('[data-part="input"]');
    await input.press('ArrowDown');
    await nextFrame(page);
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(input).not.toHaveAttribute('aria-activedescendant', /.*/);
  });
});

test.describe('empty-tortilla-combobox — the first painted frame (2026-11-22)', () => {
  const options = `
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>`;

  test('a combobox built inside an animation frame paints the label of its value at once', async ({
    page,
  }) => {
    const markup = `<empty-tortilla-combobox label="Fruit" default-value="banana">${options}</empty-tortilla-combobox>`;
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    const painted = await paintedFrames(page, markup, () => {
      const input = document.querySelector<HTMLInputElement>('#host [data-part="input"]');
      if (!input?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      return input.value;
    });
    // The options used to be read after load: a frame with an empty input first.
    expect(statesOf(painted)).toEqual(['Banana']);
  });

  test('a combobox loaded open paints its options, not "No options"', async ({ page }) => {
    const markup = `<empty-tortilla-combobox label="Fruit" default-open>${options}</empty-tortilla-combobox>`;
    await setContent(page, `<div id="host">${markup}</div>`);
    const painted = await paintedFrames(page, markup, () => {
      const panel = document.querySelector('#host [data-part="panel"]');
      if (!panel?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true }))
        return null;
      const shown = (el: Element) =>
        el.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
      const wrapper = document.querySelector('#host [data-part="input-wrapper"]')!;
      return {
        options: Array.from(panel.querySelectorAll('[role="option"]'))
          .filter(shown)
          .map((o) => o.textContent?.trim()),
        empty: Array.from(document.querySelectorAll('#host [data-part="empty"]')).some(shown),
        // Placed against the input, out of the flow; not a block across the page.
        placed:
          getComputedStyle(panel).position !== 'static' &&
          Math.round(panel.getBoundingClientRect().top) >=
            Math.round(wrapper.getBoundingClientRect().bottom),
      };
    });
    expect(statesOf(painted)).toEqual([
      { options: ['Apple', 'Banana'], empty: false, placed: true },
    ]);
  });
});
