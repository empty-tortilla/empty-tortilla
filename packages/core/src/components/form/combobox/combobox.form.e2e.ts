import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const OPTS = `
  <empty-tortilla-combobox-option value="apple" label="Apple"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="banana" label="Banana"></empty-tortilla-combobox-option>
  <empty-tortilla-combobox-option value="cherry" label="Cherry"></empty-tortilla-combobox-option>
`;

const withinForm = (body: string) =>
  `<form id="f">${body}<button type="submit">submit</button></form>`;

const entries = (page: import('@playwright/test').Page, name: string) =>
  page.evaluate(
    (n) => new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll(n),
    name,
  );

test.describe('empty-tortilla-combobox — form integration', () => {
  test('a picked option is submitted once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="fruit" label="Fruit">${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.locator('[data-part="input"]').click();
    await page.locator('[data-part="option"]').filter({ hasText: 'Apple' }).click();
    await expect.poll(() => entries(page, 'fruit')).toEqual(['apple']);
  });

  test('a value set by code is submitted once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="fruit" label="Fruit">${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.locator('empty-tortilla-combobox').evaluate((el: any) => (el.value = 'banana'));
    await expect.poll(() => entries(page, 'fruit')).toEqual(['banana']);
  });

  test('committed free text is submitted once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="free" label="Fruit" allow-custom-value>${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.locator('[data-part="input"]').fill('kiwi');
    await page.keyboard.press('Tab');
    await expect.poll(() => entries(page, 'free')).toEqual(['kiwi']);
  });

  test('multiple submits one entry per value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="many" label="Fruit" multiple>${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.locator('[data-part="input"]').click();
    await page.locator('[data-part="option"]').filter({ hasText: 'Apple' }).click();
    await page.locator('[data-part="option"]').filter({ hasText: 'Cherry' }).click();
    await expect.poll(() => entries(page, 'many')).toEqual(['apple', 'cherry']);
  });

  test('a disabled combobox submits nothing, strict or multiple', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="dis" label="One" disabled value="cherry">${OPTS}</empty-tortilla-combobox>
         <empty-tortilla-combobox name="dism" label="Many" disabled multiple>${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page
      .locator('empty-tortilla-combobox[name="dism"]')
      .evaluate((el: any) => (el.value = ['apple']));
    // The host submits nothing while disabled; no hidden input carries the value either.
    await expect(page.locator('input[type="hidden"]')).toHaveCount(0);
    expect(await entries(page, 'dis')).toEqual([]);
    expect(await entries(page, 'dism')).toEqual([]);
  });
});

test.describe('empty-tortilla-combobox — the host submits (2026-11-21)', () => {
  const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
    page.evaluate(
      ([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
      [name, form] as const,
    );

  test('a name set as a property submits; the inner input has no name and no form owner', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox id="c" label="Fruit" value="banana">${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.locator('#c').evaluate((el: any) => (el.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['banana']);
    const input = page.locator('[data-part="input"]');
    expect(await input.evaluate((el: HTMLInputElement) => [el.name, el.form])).toEqual(['', null]);
    await expect(page.locator('input[type="hidden"]')).toHaveCount(0);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-combobox form="other" name="fruit" label="Fruit" value="cherry">${OPTS}</empty-tortilla-combobox></form>`,
    );
    expect(await all(page, 'fruit', 'other')).toEqual(['cherry']);
    expect(await all(page, 'fruit', 'f')).toEqual([]);
  });

  test('form.reset() returns to the loaded value and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="fruit" label="Fruit" value="apple">${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.locator('[data-part="input"]').fill('Cher');
    await page.locator('[data-part="option"]').filter({ hasText: 'Cherry' }).click();
    await expect.poll(() => all(page, 'fruit')).toEqual(['cherry']);
    const seen = await page.evaluate(() => {
      const out: unknown[] = [];
      document
        .querySelector('empty-tortilla-combobox')!
        .addEventListener('emptyTortillaComboboxChange', (e) =>
          out.push((e as CustomEvent).detail),
        );
      (document.getElementById('f') as HTMLFormElement).reset();
      return out;
    });
    expect(seen).toEqual(['apple']);
    await expect(page.locator('[data-part="input"]')).toHaveValue('Apple');
    expect(await all(page, 'fruit')).toEqual(['apple']);
  });

  test('required: an empty combobox is invalid with its own message, at the input', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox id="c" name="fruit" label="Fruit" required required-message="Choisissez">${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    const state = await page
      .locator('#c')
      .evaluate((el: any) => [el.checkValidity(), el.validity.valueMissing, el.validationMessage]);
    expect(state).toEqual([false, true, 'Choisissez']);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('[data-part="input"]')).toBeFocused();
  });

  test('a prevented pick keeps the old value, its text and its submission', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="fruit" label="Fruit" value="apple">${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-combobox')!
        .addEventListener('emptyTortillaComboboxChange', (e) => e.preventDefault()),
    );
    await page.locator('[data-part="input"]').fill('Ban');
    await page.locator('[data-part="option"]').filter({ hasText: 'Banana' }).click();
    await expect(page.locator('[data-part="input"]')).toHaveValue('Apple');
    expect(await all(page, 'fruit')).toEqual(['apple']);
  });

  test('free text: Enter with nothing highlighted commits and submits the form', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-combobox name="free" label="Fruit" allow-custom-value>${OPTS}</empty-tortilla-combobox>`,
      ),
    );
    await page.evaluate(() => {
      (window as any).__sent = null;
      document.getElementById('f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        (window as any).__sent = new FormData(e.target as HTMLFormElement).getAll('free');
      });
    });
    await page.locator('[data-part="input"]').fill('kiwi');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__sent)).toEqual(['kiwi']);
  });

  test('a <label for> pointing at the host names the input', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Snack</label><empty-tortilla-combobox id="ext">${OPTS}</empty-tortilla-combobox>`,
    );
    await expect(page.getByRole('combobox', { name: 'Snack' })).toBeVisible();
  });
});
