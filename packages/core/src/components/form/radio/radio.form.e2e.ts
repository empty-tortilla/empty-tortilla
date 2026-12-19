import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const set = (name = 'size', extra = '') => `
  <empty-tortilla-radio id="s" name="${name}" value="s" label="Small" ${extra}></empty-tortilla-radio>
  <empty-tortilla-radio id="m" name="${name}" value="m" label="Medium"></empty-tortilla-radio>
  <empty-tortilla-radio id="l" name="${name}" value="l" label="Large"></empty-tortilla-radio>
`;

const withinForm = (body: string, id = 'f') => `
  <form id="${id}">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const all = (page: import('@playwright/test').Page, name: string, form = '#f') =>
  page.evaluate(([n, f]) => new FormData(document.querySelector<HTMLFormElement>(f)!).getAll(n), [
    name,
    form,
  ] as const);

test.describe('empty-tortilla-radio — standalone sets and the form', () => {
  test('the host submits the picked value; the inner radios have no form owner', async ({
    page,
  }) => {
    await setContent(page, withinForm(set()));
    expect(await all(page, 'size')).toEqual([]);
    await page.getByRole('radio', { name: 'Medium' }).click();
    expect(await all(page, 'size')).toEqual(['m']);
    const inner = await page
      .locator('#m input')
      .evaluate((i: HTMLInputElement) => ({ form: i.form, submits: i.name === 'size' }));
    expect(inner).toEqual({ form: null, submits: false });
  });

  test('a name set as a property submits', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-radio id="r" value="x" checked label="X"></empty-tortilla-radio>',
      ),
    );
    await page.locator('#r').evaluate((r: any) => (r.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['x']);
  });

  test('picking one unchecks the rest of its set, and the arrow keys move through the set', async ({
    page,
  }) => {
    await setContent(page, withinForm(set()));
    await page.getByRole('radio', { name: 'Small' }).click();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Medium' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Medium' })).toBeFocused();
    expect(
      await page.evaluate(() =>
        ['s', 'm', 'l'].map((id) => (document.getElementById(id) as any).checked),
      ),
    ).toEqual([false, true, false]);
    expect(await all(page, 'size')).toEqual(['m']);
  });

  test('two forms with radios named alike are two sets, as native radios are', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-radio id="a1" name="x" value="1" label="A one"></empty-tortilla-radio><empty-tortilla-radio id="a2" name="x" value="2" label="A two"></empty-tortilla-radio>',
        'a',
      ) +
        withinForm(
          '<empty-tortilla-radio id="b1" name="x" value="1" label="B one" checked></empty-tortilla-radio>',
          'b',
        ),
    );
    await page.getByRole('radio', { name: 'A two' }).click();
    expect(await all(page, 'x', '#a')).toEqual(['2']);
    expect(await all(page, 'x', '#b')).toEqual(['1']);
    await expect(page.getByRole('radio', { name: 'B one' })).toBeChecked();
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-radio form="other" name="r" value="v" checked label="V"></empty-tortilla-radio></form>`,
    );
    expect(await all(page, 'r', '#other')).toEqual(['v']);
    expect(await all(page, 'r', '#f')).toEqual([]);
  });

  test('a prevented change puts the previous pick back, shown and submitted', async ({ page }) => {
    await setContent(page, withinForm(set('size', 'checked')));
    await page.evaluate(() =>
      document.addEventListener('emptyTortillaRadioChange', (e) => e.preventDefault()),
    );
    await page.getByRole('radio', { name: 'Large' }).click();
    await expect(page.getByRole('radio', { name: 'Small' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Large' })).not.toBeChecked();
    expect(
      await page.evaluate(() =>
        ['s', 'm', 'l'].map((id) => (document.getElementById(id) as any).checked),
      ),
    ).toEqual([true, false, false]);
    expect(await all(page, 'size')).toEqual(['s']);
  });

  test('no change event at load, nor for a write from script', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__n = 0;
      document.addEventListener('emptyTortillaRadioChange', () => (window as any).__n++);
    });
    await setContent(page, withinForm(set('size', 'default-checked')));
    await page.locator('#l').evaluate((r: any) => (r.checked = true));
    await expect(page.getByRole('radio', { name: 'Large' })).toBeChecked();
    // Checking one from script unchecks the rest of its set, as a native radio does.
    expect(await page.locator('#s').evaluate((r: any) => r.checked)).toBe(false);
    expect(await page.evaluate(() => (window as any).__n)).toBe(0);
  });

  test('form.reset() returns each radio to defaultChecked, and the picked one reports it', async ({
    page,
  }) => {
    await setContent(page, withinForm(set('size', 'default-checked')));
    await page.getByRole('radio', { name: 'Large' }).click();
    const events = await page.evaluate(() => {
      const seen: unknown[] = [];
      document.addEventListener('emptyTortillaRadioChange', (e: any) => seen.push(e.detail));
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(events).toEqual(['s']);
    await expect(page.getByRole('radio', { name: 'Small' })).toBeChecked();
    expect(await all(page, 'size')).toEqual(['s']);
  });

  test('required: the set is invalid until one of its radios is picked', async ({ page }) => {
    await setContent(
      page,
      withinForm(set('size', 'required required-message="Choisissez une taille"')),
    );
    // As native radios: one required radio makes every radio of the set missing.
    expect(
      await page.locator('#m').evaluate((el: any) => ({
        valid: el.checkValidity(),
        missing: el.validity.valueMissing,
      })),
    ).toEqual({ valid: false, missing: true });
    expect(
      await page.locator('#s').evaluate((el: any) => ({
        valid: el.checkValidity(),
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      })),
    ).toEqual({ valid: false, missing: true, message: 'Choisissez une taille' });
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole('radio', { name: 'Small' })).toBeFocused();
    // Then pick with the keyboard on the control the blocked submit focused: Firefox's own
    // validation bubble swallows the next pointer click, on native controls too.
    await page.keyboard.press('Space');
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity()),
    ).toBe(true);
  });

  test('a <label for> pointing at the host names the radio, and clicking it picks it', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<label for="r">Express</label><empty-tortilla-radio id="r" name="ship" value="express"></empty-tortilla-radio>',
      ),
    );
    await expect(page.getByRole('radio', { name: 'Express' })).toBeVisible();
    await page.locator('label[for="r"]').click();
    expect(await all(page, 'ship')).toEqual(['express']);
  });

  test('a host aria-label moves onto the input', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-radio id="r" value="x" aria-label="Pick X"></empty-tortilla-radio>',
      ),
    );
    await expect(page.getByRole('radio', { name: 'Pick X' })).toBeVisible();
    expect(await page.locator('#r').getAttribute('aria-label')).toBeNull();
  });
});
