import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
  page.evaluate(([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n), [
    name,
    form,
  ] as const);

const withSuggestions = async (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll('empty-tortilla-autocomplete'))
      (el as any).suggestions = ['Paris', 'Prague', 'Perth'];
  });

test.describe('empty-tortilla-autocomplete — form integration', () => {
  test('the host submits the text under a name set as a property, once', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-autocomplete id="a" label="City" value="Paris"></empty-tortilla-autocomplete></form>`,
    );
    await page.locator('#a').evaluate((el: any) => (el.name = 'city'));
    await expect.poll(() => all(page, 'city')).toEqual(['Paris']);
    // Neither the inner combobox nor its input submits.
    const inner = await page.evaluate(() => {
      const cb = document.querySelector('empty-tortilla-combobox') as any;
      const input = document.querySelector<HTMLInputElement>('[data-part="input"]')!;
      return [cb.form, input.name, input.form];
    });
    expect(inner).toEqual([null, '', null]);
    await page.locator('[data-part="input"]').fill('Lyon');
    await page.keyboard.press('Tab');
    await expect.poll(() => all(page, 'city')).toEqual(['Lyon']);
  });

  test('form="id" submits to that form; an empty field sends ""', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-autocomplete form="other" name="city" label="City"></empty-tortilla-autocomplete></form>`,
    );
    expect(await all(page, 'city', 'other')).toEqual(['']);
    expect(await all(page, 'city', 'f')).toEqual([]);
  });

  test('form.reset() returns to the loaded text and fires Change once', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-autocomplete name="city" label="City" value="Paris"></empty-tortilla-autocomplete></form>`,
    );
    await withSuggestions(page);
    await page.locator('[data-part="input"]').fill('Rome');
    await page.keyboard.press('Tab');
    await expect.poll(() => all(page, 'city')).toEqual(['Rome']);
    const seen = await page.evaluate(() => {
      const out: unknown[] = [];
      document
        .querySelector('empty-tortilla-autocomplete')!
        .addEventListener('emptyTortillaAutocompleteChange', (e) =>
          out.push((e as CustomEvent).detail),
        );
      (document.getElementById('f') as HTMLFormElement).reset();
      return out;
    });
    expect(seen).toEqual(['Paris']);
    await expect(page.locator('[data-part="input"]')).toHaveValue('Paris');
  });

  test('required: an empty field is invalid at the input; Enter submits once filled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-autocomplete id="a" name="city" label="City" required required-message="Indiquez une ville"></empty-tortilla-autocomplete></form>`,
    );
    const state = await page
      .locator('#a')
      .evaluate((el: any) => [el.checkValidity(), el.validity.valueMissing, el.validationMessage]);
    expect(state).toEqual([false, true, 'Indiquez une ville']);
    await page.evaluate(() => {
      (window as any).__sent = null;
      document.getElementById('f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        (window as any).__sent = new FormData(e.target as HTMLFormElement).getAll('city');
      });
    });
    await page.locator('[data-part="input"]').fill('Oslo');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__sent)).toEqual(['Oslo']);
  });

  test('a prevented Change puts the committed text back', async ({ page }) => {
    await setContent(
      page,
      // A control after the field, so Tab leaves it: with nothing to Tab to, Firefox keeps focus.
      `<form id="f"><empty-tortilla-autocomplete name="city" label="City" value="Paris"></empty-tortilla-autocomplete><button type="button">Next</button></form>`,
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-autocomplete')!
        .addEventListener('emptyTortillaAutocompleteChange', (e) => e.preventDefault()),
    );
    await page.locator('[data-part="input"]').fill('Rome');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="input"]')).toHaveValue('Paris');
    expect(await all(page, 'city')).toEqual(['Paris']);
  });

  test('aria-label on the host and a <label for> name the input', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-autocomplete aria-label="Search cities"></empty-tortilla-autocomplete>
       <label for="ext">Town</label><empty-tortilla-autocomplete id="ext"></empty-tortilla-autocomplete>`,
    );
    await expect(page.getByRole('combobox', { name: 'Search cities' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Town' })).toBeVisible();
  });
});
