import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const OPTIONS = `
  <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
`;

const withinForm = (body: string) =>
  `<form id="f">${body}<button type="submit">submit</button></form>`;

const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
  page.evaluate(([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n), [
    name,
    form,
  ] as const);

test.describe('empty-tortilla-listbox — form integration', () => {
  test('a name set as a property submits the selection, one entry per value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-listbox id="l" aria-label="Fruit" multiple value="apple,cherry">${OPTIONS}</empty-tortilla-listbox>`,
      ),
    );
    await page.locator('#l').evaluate((el: any) => (el.name = 'fruit'));
    await expect.poll(() => all(page, 'fruit')).toEqual(['apple', 'cherry']);
    // Banana is picked last but submits between the two, in option order (as a native
    // <select multiple> does).
    await page.getByRole('option', { name: 'Banana' }).click();
    await expect.poll(() => all(page, 'fruit')).toEqual(['apple', 'banana', 'cherry']);
    expect(await page.locator('#l').evaluate((el: any) => el.value)).toEqual([
      'apple',
      'banana',
      'cherry',
    ]);
  });

  test('nothing selected submits nothing; disabled submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-listbox name="a" aria-label="A">${OPTIONS}</empty-tortilla-listbox>
         <empty-tortilla-listbox name="b" aria-label="B" value="apple" disabled>${OPTIONS}</empty-tortilla-listbox>`,
      ),
    );
    expect(await all(page, 'a')).toEqual([]);
    expect(await all(page, 'b')).toEqual([]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-listbox form="other" name="fruit" aria-label="Fruit" value="banana">${OPTIONS}</empty-tortilla-listbox></form>`,
    );
    expect(await all(page, 'fruit', 'other')).toEqual(['banana']);
    expect(await all(page, 'fruit', 'f')).toEqual([]);
  });

  test('form.reset() returns to the loaded value and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-listbox name="fruit" aria-label="Fruit" value="apple">${OPTIONS}</empty-tortilla-listbox>`,
      ),
    );
    await page.getByRole('option', { name: 'Cherry' }).click();
    await expect.poll(() => all(page, 'fruit')).toEqual(['cherry']);
    const changes = await page.evaluate(() => {
      const seen: unknown[] = [];
      document
        .querySelector('empty-tortilla-listbox')!
        .addEventListener('emptyTortillaListboxChange', (e) =>
          seen.push((e as CustomEvent).detail),
        );
      (document.getElementById('f') as HTMLFormElement).reset();
      return seen;
    });
    expect(changes).toEqual(['apple']);
    await expect(page.getByRole('option', { name: 'Apple' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await all(page, 'fruit')).toEqual(['apple']);
  });

  test('required: an empty listbox is invalid with its own message', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-listbox id="l" name="fruit" aria-label="Fruit" required required-message="Choisissez un fruit">${OPTIONS}</empty-tortilla-listbox>`,
      ),
    );
    const state = await page.locator('#l').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(state).toEqual({ valid: false, missing: true, message: 'Choisissez un fruit' });
    await page.getByRole('option', { name: 'Apple' }).click();
    expect(await page.locator('#l').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('a prevented Change keeps the selection; a programmatic write fires nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-listbox name="fruit" aria-label="Fruit" value="apple">${OPTIONS}</empty-tortilla-listbox>`,
      ),
    );
    const seen = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-listbox') as any;
      const out: unknown[] = [];
      el.addEventListener('emptyTortillaListboxChange', (e: CustomEvent) => {
        out.push(e.detail);
        e.preventDefault();
      });
      el.value = 'banana';
      el.value = 'apple';
      return out;
    });
    expect(seen).toEqual([]);
    await page.getByRole('option', { name: 'Cherry' }).click();
    await expect(page.getByRole('option', { name: 'Apple' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await all(page, 'fruit')).toEqual(['apple']);
  });

  test('a <label for> pointing at the host names the list; a host aria-label moves to it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Snack</label><empty-tortilla-listbox id="ext">${OPTIONS}</empty-tortilla-listbox>
       <empty-tortilla-listbox id="named" aria-label="Fruit">${OPTIONS}</empty-tortilla-listbox>`,
    );
    await expect(page.getByRole('listbox', { name: 'Snack' })).toBeVisible();
    await expect(page.getByRole('listbox', { name: 'Fruit' })).toBeVisible();
    expect(await page.locator('#named').getAttribute('aria-label')).toBeNull();
  });
});
