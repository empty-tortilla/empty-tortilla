import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const boxes = `
  <empty-tortilla-checkbox value="ham" label="Ham"></empty-tortilla-checkbox>
  <empty-tortilla-checkbox value="olives" label="Olives"></empty-tortilla-checkbox>
  <empty-tortilla-checkbox value="basil" label="Basil"></empty-tortilla-checkbox>
`;

const group = (attrs = '') =>
  `<empty-tortilla-checkbox-group id="g" label="Toppings" ${attrs}>${boxes}</empty-tortilla-checkbox-group>`;

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const all = (page: import('@playwright/test').Page, name: string, form = '#f') =>
  page.evaluate(([n, f]) => new FormData(document.querySelector<HTMLFormElement>(f)!).getAll(n), [
    name,
    form,
  ] as const);

test.describe('empty-tortilla-checkbox-group — form integration', () => {
  test('the host submits one entry per checked value; the boxes submit nothing', async ({
    page,
  }) => {
    await setContent(page, withinForm(group('name="t" value="ham,basil"')));
    expect(await all(page, 't')).toEqual(['ham', 'basil']);
    expect(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('empty-tortilla-checkbox input')).map((i: any) => ({
          name: i.getAttribute('name'),
          form: i.form,
        })),
      ),
    ).toEqual([
      { name: null, form: null },
      { name: null, form: null },
      { name: null, form: null },
    ]);
  });

  test('a name set as a property submits, and a click updates the entries', async ({ page }) => {
    await setContent(page, withinForm(group()));
    await page.locator('#g').evaluate((g: any) => (g.name = 'viaProp'));
    await page.getByRole('checkbox', { name: 'Olives' }).click();
    await expect.poll(() => all(page, 'viaProp')).toEqual(['olives']);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form><form id="f">${group('form="other" name="t" value="ham"')}</form>`,
    );
    expect(await all(page, 't', '#other')).toEqual(['ham']);
    expect(await all(page, 't', '#f')).toEqual([]);
  });

  test('a prevented change puts the previous list back, shown and submitted', async ({ page }) => {
    await setContent(page, withinForm(group('name="t" value="ham"')));
    await page.evaluate(() =>
      document.addEventListener('emptyTortillaCheckboxGroupChange', (e) => e.preventDefault()),
    );
    await page.getByRole('checkbox', { name: 'Olives' }).click();
    await expect(page.getByRole('checkbox', { name: 'Olives' })).not.toBeChecked();
    expect(await page.locator('#g').evaluate((g: any) => g.value)).toEqual(['ham']);
    expect(await all(page, 't')).toEqual(['ham']);
  });

  test('no change event at load, nor for a write from script', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__n = 0;
      document.addEventListener('emptyTortillaCheckboxGroupChange', () => (window as any).__n++);
    });
    await setContent(page, withinForm(group('name="t" default-value="olives"')));
    await page.locator('#g').evaluate((g: any) => (g.value = ['basil']));
    await expect(page.getByRole('checkbox', { name: 'Basil' })).toBeChecked();
    expect(await page.evaluate(() => (window as any).__n)).toBe(0);
  });

  test('form.reset() returns to defaultValue and emits once', async ({ page }) => {
    await setContent(page, withinForm(group('name="t" default-value="olives"')));
    await page.getByRole('checkbox', { name: 'Ham' }).click();
    const events = await page.evaluate(async () => {
      const seen: unknown[] = [];
      document.addEventListener('emptyTortillaCheckboxGroupChange', (e: any) =>
        seen.push(e.detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      // negative check: the reset emits once, and nothing follows
      await new Promise((r) => setTimeout(r, 50));
      return seen;
    });
    expect(events).toEqual([['olives']]);
    expect(await all(page, 't')).toEqual(['olives']);
    await expect(page.getByRole('checkbox', { name: 'Ham' })).not.toBeChecked();
  });

  test('required: nothing checked is invalid with its message, and a blocked submit focuses the first box', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(group('name="t" required required-message="Choisissez au moins une"')),
    );
    expect(
      await page.locator('#g').evaluate((el: any) => ({
        valid: el.checkValidity(),
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      })),
    ).toEqual({ valid: false, missing: true, message: 'Choisissez au moins une' });
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole('checkbox', { name: 'Ham' })).toBeFocused();
    // Then pick with the keyboard on the control the blocked submit focused: Firefox's own
    // validation bubble swallows the next pointer click, on native controls too.
    await page.keyboard.press('Space');
    expect(await page.locator('#g').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('required is heard: the group name says it', async ({ page }) => {
    await setContent(page, withinForm(group('required required-text="requis"')));
    await expect(page.getByRole('group', { name: 'Toppings requis' })).toBeVisible();
  });

  test('invalid blocks the form with errorText', async ({ page }) => {
    await setContent(
      page,
      withinForm(group('name="t" value="ham" invalid error-text="Pas de jambon"')),
    );
    expect(
      await page.locator('#g').evaluate((el: any) => ({
        valid: el.checkValidity(),
        custom: el.validity.customError,
        message: el.validationMessage,
      })),
    ).toEqual({ valid: false, custom: true, message: 'Pas de jambon' });
  });

  test('a read-only required group is submitted but never invalid', async ({ page }) => {
    await setContent(page, withinForm(group('name="t" required readonly')));
    expect(await page.locator('#g').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('a host aria-label names the group', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-checkbox-group id="g" aria-label="Extras">${boxes}</empty-tortilla-checkbox-group>`,
      ),
    );
    await expect(page.getByRole('group', { name: 'Extras' })).toBeVisible();
    expect(await page.locator('#g').getAttribute('aria-label')).toBeNull();
  });
});
