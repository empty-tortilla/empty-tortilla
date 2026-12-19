import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent, spyOnEvent } from '../../../e2e-utils';

/**
 * A list opened over a selection shows every option: the label in the input is the value, not a
 * query, until the user edits it. (It used to list the selected option alone until the text was
 * deleted.)
 */
const FRUIT = (attrs = 'value="banana"') => `
  <empty-tortilla-combobox id="cb" label="Fruit" ${attrs}>
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="date" label="Date"></empty-tortilla-combobox-option>
  </empty-tortilla-combobox>
  <button id="after">After</button>
`;

const ALL = ['Apple', 'Banana', 'Cherry', 'Date'];

const input = (page: Page) => page.locator('#cb [data-part="input"]');
const panel = (page: Page) => page.locator('#cb [data-part="listbox"] [data-part="panel"]');
const labels = (page: Page) =>
  page
    .locator('#cb [role="option"]')
    .evaluateAll((els) => els.map((el) => (el.textContent ?? '').trim()));
/** The label of the option the cursor is on, `null` with no cursor. */
const active = (page: Page) =>
  input(page).evaluate((el) => {
    const id = el.getAttribute('aria-activedescendant');
    return id ? (document.getElementById(id)?.textContent ?? '').trim() : null;
  });
// The list and the cursor are written by the render that follows a key: read by polling.
const value = (page: Page) =>
  page.locator('#cb').evaluate((el) => (el as unknown as { value: unknown }).value);

test.describe('empty-tortilla-combobox: a list reopened over a selection', () => {
  test('a click on the input lists every option, the selected one marked', async ({ page }) => {
    await setContent(page, FRUIT());
    await expect(input(page)).toHaveValue('Banana');
    await input(page).click();
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => labels(page)).toEqual(ALL);
    await expect(page.locator('#cb [role="option"]').nth(1)).toHaveAttribute(
      'data-state',
      'selected',
    );
    await expect.poll(() => active(page)).toBeNull();
  });

  test('the trigger button, show() and openOnFocus list every option too', async ({ page }) => {
    await setContent(page, FRUIT());
    await page.locator('#cb [data-part="trigger-button"]').click();
    await expect.poll(() => labels(page)).toEqual(ALL);
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();

    await page.locator('#cb').evaluate((el) => (el as unknown as { show(): void }).show());
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => labels(page)).toEqual(ALL);

    await setContent(page, FRUIT('value="banana" open-on-focus'));
    await input(page).focus();
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => labels(page)).toEqual(ALL);
  });

  test('ArrowDown opens on the selected option, and the arrows go on from it', async ({ page }) => {
    await setContent(page, FRUIT());
    const changes = await spyOnEvent(page, 'emptyTortillaComboboxChange');
    await input(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => labels(page)).toEqual(ALL);
    await expect.poll(() => active(page)).toBe('Banana');
    // Enter there changes nothing: the list closes on the value it had.
    await page.keyboard.press('Enter');
    await expect(panel(page)).toBeHidden();
    expect(await value(page)).toBe('banana');
    expect(await changes()).toEqual([]);

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => active(page)).toBe('Cherry');
    await page.keyboard.press('Enter');
    expect(await value(page)).toBe('cherry');
    await expect(input(page)).toHaveValue('Cherry');

    // And upwards from the new selection.
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => active(page)).toBe('Cherry');
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => active(page)).toBe('Banana');
  });

  test('in a list opened by a click, the first arrow starts from the selected option', async ({
    page,
  }) => {
    await setContent(page, FRUIT('value="cherry"'));
    await input(page).click();
    await expect.poll(() => active(page)).toBeNull();
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => active(page)).toBe('Cherry');
    await page.keyboard.press('ArrowUp');
    await expect.poll(() => active(page)).toBe('Banana');
  });

  test('an edit makes the text a query: the list is filtered until it closes', async ({ page }) => {
    await setContent(page, FRUIT());
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(ALL);
    // A character deleted.
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await expect(input(page)).toHaveValue('Banan');
    await expect.poll(() => labels(page)).toEqual(['Banana']);
    // Typed back to the label: still what the user typed.
    await page.keyboard.type('a');
    await expect(input(page)).toHaveValue('Banana');
    await expect.poll(() => labels(page)).toEqual(['Banana']);
    // Closed and opened again, the label is the value once more.
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(input(page)).toHaveValue('Banana');
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => labels(page)).toEqual(ALL);
  });

  test('typing over the label filters by what is typed', async ({ page }) => {
    await setContent(page, FRUIT());
    await input(page).click();
    await input(page).selectText();
    await page.keyboard.type('ch');
    await expect.poll(() => labels(page)).toEqual(['Cherry']);
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => active(page)).toBe('Cherry');
    await page.keyboard.press('Enter');
    expect(await value(page)).toBe('cherry');
    // Typing into the closed field opens a filtered list, not the whole one.
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => labels(page)).toEqual(['Cherry']);
  });

  test('highlightMatches marks nothing in a list opened over the selection', async ({ page }) => {
    await setContent(page, FRUIT('value="banana" highlight-matches'));
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(ALL);
    await expect(page.locator('#cb [data-part="match"]')).toHaveCount(0);
    await page.keyboard.press('End');
    await page.keyboard.press('Backspace');
    await expect(page.locator('#cb [data-part="match"]')).toHaveText(['Banan']);
  });

  test('a disabled selected option does not take the cursor', async ({ page }) => {
    await setContent(page, FRUIT());
    await page
      .locator('#cb empty-tortilla-combobox-option[value="banana"]')
      .evaluate((el) => ((el as unknown as { disabled: boolean }).disabled = true));
    await input(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => labels(page)).toEqual(ALL);
    await expect.poll(() => active(page)).toBe('Apple');
  });

  test('with no selection ArrowDown still opens on the first option', async ({ page }) => {
    await setContent(page, FRUIT(''));
    await input(page).focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => labels(page)).toEqual(ALL);
    await expect.poll(() => active(page)).toBe('Apple');
  });

  test('free text is always a query: its list is the suggestions for the text', async ({
    page,
  }) => {
    await setContent(page, FRUIT('value="Banana" allow-custom-value'));
    await expect(input(page)).toHaveValue('Banana');
    await input(page).click();
    await expect(panel(page)).toBeVisible();
    await expect.poll(() => labels(page)).toEqual(['Banana']);
  });

  test('multiple: the input holds only a query, and the list opens whole', async ({ page }) => {
    await setContent(page, FRUIT(`multiple value='["banana"]'`));
    await input(page).click();
    await expect.poll(() => labels(page)).toEqual(ALL);
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => active(page)).toBe('Apple');
  });
});
