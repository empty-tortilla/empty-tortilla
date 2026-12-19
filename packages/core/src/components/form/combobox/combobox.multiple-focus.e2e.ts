import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * `multiple`: the input keeps focus, and stays the same element, while the chips before it and
 * the buttons after it come and go. With `clearable`, the last value going takes the clear
 * button with it in the same render; the input sat between the two, was made anew, and focus
 * fell to the page: the keyboard user had lost the field.
 */
const MULTI = (attrs = 'clearable') => `
  <empty-tortilla-combobox id="cb" label="Fruit" multiple ${attrs} value='["apple","banana"]'>
    <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
    <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
  </empty-tortilla-combobox>
  <button id="after">After</button>
`;

const input = (page: Page) => page.locator('#cb [data-part="input"]');
const chips = (page: Page) => page.locator('#cb [data-part="chip"]');
const clear = (page: Page) => page.locator('#cb [data-part="clear-button"]');

/**
 * Marks the input element and counts what would betray a lost field: a `focusout` to nothing,
 * and the combobox's own Blur.
 */
const watch = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector('#cb [data-part="input"]') as HTMLElement & {
      marked?: boolean;
    };
    el.marked = true;
    const seen = { lost: 0, blur: 0 };
    (window as unknown as { seen: typeof seen }).seen = seen;
    document.addEventListener('focusout', (e) => {
      if (!(e as FocusEvent).relatedTarget) seen.lost++;
    });
    document.addEventListener('emptyTortillaComboboxBlur', () => seen.blur++);
  });

/** The input is the element it was, still focused, and focus never fell to the page. */
const expectFieldKept = async (page: Page) => {
  await expect(input(page)).toBeFocused();
  const state = await page.evaluate(() => {
    const el = document.querySelector('#cb [data-part="input"]') as HTMLElement & {
      marked?: boolean;
    };
    return { same: el.marked === true, ...(window as unknown as { seen: object }).seen };
  });
  expect(state).toEqual({ same: true, lost: 0, blur: 0 });
};

test.describe('empty-tortilla-combobox: multiple keeps its input', () => {
  test('Backspace removes the last value and the field is still there to type in', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    await input(page).click();
    await page.keyboard.press('Escape');
    await watch(page);
    await page.keyboard.press('Backspace');
    await expect(chips(page)).toHaveCount(1);
    await expectFieldKept(page);
    await page.keyboard.press('Backspace');
    await expect(chips(page)).toHaveCount(0);
    await expect(clear(page)).toHaveCount(0);
    await expectFieldKept(page);
    // Typing goes into the field and opens the list.
    await page.keyboard.type('ch');
    await expect(input(page)).toHaveValue('ch');
    await expect(page.locator('#cb [role="option"]')).toHaveText(['Cherry']);
  });

  test('Escape on the closed list clears every value and keeps the field', async ({ page }) => {
    await setContent(page, MULTI());
    await input(page).click();
    await watch(page);
    await page.keyboard.press('Escape');
    await expect(chips(page)).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(chips(page)).toHaveCount(0);
    await expectFieldKept(page);
  });

  test('the clear button clears every value and focus stays in the field', async ({ page }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await watch(page);
    await clear(page).click();
    await expect(chips(page)).toHaveCount(0);
    await expect(clear(page)).toHaveCount(0);
    await expectFieldKept(page);
  });

  test("a chip's remove button, by mouse and by Enter, ends with focus in the field", async ({
    page,
  }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    await watch(page);
    await page.getByRole('button', { name: 'Remove Apple' }).click();
    await expect(chips(page)).toHaveCount(1);
    await expect(input(page)).toBeFocused();
    // The last one, from a reader's cursor: focus put on its remove button (no Tab reaches
    // it), Enter presses it.
    await page.getByRole('button', { name: 'Remove Banana' }).focus();
    await expect(page.getByRole('button', { name: 'Remove Banana' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(chips(page)).toHaveCount(0);
    await expect(input(page)).toBeFocused();
    const same = await page.evaluate(
      () =>
        (document.querySelector('#cb [data-part="input"]') as HTMLElement & { marked?: boolean })
          .marked === true,
    );
    expect(same).toBe(true);
  });

  test('the input is the one Tab stop, however many chips come before it', async ({ page }) => {
    await setContent(page, `<button id="before">Before</button>${MULTI()}`);
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#before')).toBeFocused();
    // Still buttons, for a pointer and a reader's cursor.
    for (const name of ['Remove Apple', 'Remove Banana']) {
      await expect(page.getByRole('button', { name })).toHaveAttribute('tabindex', '-1');
    }
  });

  test('by keyboard a value goes by Backspace or by picking its option again', async ({ page }) => {
    await setContent(page, MULTI());
    await input(page).focus();
    // Apple, the first value: its option, picked again in the list.
    await page.keyboard.press('ArrowDown');
    await expect(input(page)).toHaveAttribute('aria-activedescendant', /.+/);
    await page.keyboard.press('Enter');
    await expect(chips(page)).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Remove Banana' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Remove Apple' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Backspace');
    await expect(chips(page)).toHaveCount(0);
    await expect(input(page)).toBeFocused();
  });

  test('Enter on the only selected option removes it and leaves the list open', async ({
    page,
  }) => {
    await setContent(page, MULTI().replace('["apple","banana"]', '["apple"]'));
    await input(page).click();
    await expect(page.locator('#cb [data-part="listbox"] [data-part="panel"]')).toBeVisible();
    await watch(page);
    // The cursor goes to Apple, the one selected option.
    await page.keyboard.press('ArrowDown');
    await expect(input(page)).toHaveAttribute('aria-activedescendant', /.+/);
    await page.keyboard.press('Enter');
    await expect(chips(page)).toHaveCount(0);
    await expectFieldKept(page);
    await expect(page.locator('#cb [data-part="listbox"] [data-part="panel"]')).toBeVisible();
  });

  test('a click on the only selected option removes it and focus stays in the field', async ({
    page,
  }) => {
    await setContent(page, MULTI().replace('["apple","banana"]', '["apple"]'));
    await input(page).click();
    await watch(page);
    await page.locator('#cb [role="option"]').filter({ hasText: 'Apple' }).click();
    await expect(chips(page)).toHaveCount(0);
    await expectFieldKept(page);
  });

  test('the first value picked brings the clear button without disturbing the field', async ({
    page,
  }) => {
    await setContent(page, MULTI().replace(`value='["apple","banana"]'`, ''));
    await input(page).click();
    await watch(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(chips(page)).toHaveCount(1);
    await expect(clear(page)).toHaveCount(1);
    await expectFieldKept(page);
  });

  test('the field keeps its place while clearable, readonly and the open button change with the values', async ({
    page,
  }) => {
    // A consumer that binds `clearable` to its own state changes it in the render that changes
    // the value.
    await setContent(page, MULTI());
    await input(page).focus();
    await watch(page);
    await page.evaluate(() => {
      const el = document.querySelector('#cb') as HTMLElement & {
        value: string[];
        clearable: boolean;
        hideTriggerButton: boolean;
      };
      el.value = [];
      el.clearable = false;
      el.hideTriggerButton = true;
    });
    await expect(chips(page)).toHaveCount(0);
    await expect(page.locator('#cb [data-part="trigger-button"]')).toHaveCount(0);
    await expectFieldKept(page);
    await page.evaluate(() => {
      const el = document.querySelector('#cb') as HTMLElement & {
        value: string[];
        clearable: boolean;
        hideTriggerButton: boolean;
      };
      el.value = ['cherry'];
      el.clearable = true;
      el.hideTriggerButton = false;
    });
    await expect(chips(page)).toHaveCount(1);
    await expect(clear(page)).toHaveCount(1);
    await expectFieldKept(page);
  });

  test('the chips are laid out as before: each a child box of the input wrapper, in order before the input', async ({
    page,
  }) => {
    await setContent(page, MULTI());
    const layout = await page.evaluate(() => {
      const wrapper = document.querySelector('#cb [data-part="input-wrapper"]') as HTMLElement;
      wrapper.style.display = 'flex';
      wrapper.style.gap = '10px';
      const x = (sel: string) =>
        Array.from(wrapper.querySelectorAll(sel)).map((el) =>
          Math.round(el.getBoundingClientRect().left),
        );
      return {
        chips: x('[data-part="chip"] [data-empty-tortilla-component-name="chip"]'),
        input: x('[data-part="input"]')[0],
        // Nothing between the wrapper and the chips takes a box of its own.
        boxes: Array.from(wrapper.querySelectorAll('[data-part="chips"]')).map(
          (el) => getComputedStyle(el).display,
        ),
      };
    });
    expect(layout.chips).toHaveLength(2);
    expect(layout.chips[0]).toBeLessThan(layout.chips[1]);
    expect(layout.chips[1]).toBeLessThan(layout.input);
    expect(layout.boxes).toEqual(['contents']);
  });
});
