import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

test.describe('empty-tortilla-checkbox — form integration', () => {
  test('checked=true contributes name=value to FormData', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox name="tos" value="yes" checked label="Accept"></empty-tortilla-checkbox>',
      ),
    );
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('tos');
    });
    expect(formValue).toBe('yes');
  });

  test('form.reset() restores initial checked state', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox name="tos" value="yes" label="Accept"></empty-tortilla-checkbox>',
      ),
    );
    await page.locator('input[type="checkbox"]').click();
    await expect(page.locator('input[type="checkbox"]')).toBeChecked();
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('input[type="checkbox"]')).not.toBeChecked();
  });

  test('form.reset() keeps an untouched initially-checked checkbox checked and submitted', async ({
    page,
  }) => {
    // The platform resets the inner input to its (never rendered) `checked` attribute before
    // formResetCallback runs, so the callback has to write the native state back.
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox name="tos" value="yes" checked label="Accept"></empty-tortilla-checkbox>',
      ),
    );
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('input[type="checkbox"]')).toBeChecked();
    const all = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('tos'),
    );
    expect(all).toEqual(['yes']);
  });

  test('toggled off then on, then reset: still checked and submitted, no change event', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox name="tos" value="yes" checked label="Accept"></empty-tortilla-checkbox>',
      ),
    );
    const input = page.locator('input[type="checkbox"]');
    await input.click();
    await input.click();
    await page.evaluate(() => {
      (window as any).__changes = [];
      document.addEventListener('emptyTortillaCheckboxChange', (e: any) =>
        (window as any).__changes.push(e.detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
    });
    await expect(input).toBeChecked();
    const all = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('tos'),
    );
    expect(all).toEqual(['yes']);
    expect(await page.evaluate(() => (window as any).__changes)).toEqual([]);
  });

  test('invalid state makes form.reportValidity() return false', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox name="tos" value="yes" label="Accept" invalid error-text="required"></empty-tortilla-checkbox>',
      ),
    );
    const reportResult = await page.evaluate(() =>
      document.querySelector<HTMLFormElement>('#f')!.reportValidity(),
    );
    expect(reportResult).toBe(false);
  });

  const all = (page: import('@playwright/test').Page, name: string, form = '#f') =>
    page.evaluate(([n, f]) => new FormData(document.querySelector<HTMLFormElement>(f)!).getAll(n), [
      name,
      form,
    ] as const);

  test('the host submits: a name set as a property works, the input has no name or form', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" checked label="Accept"></empty-tortilla-checkbox>',
      ),
    );
    await page.locator('#c').evaluate((c: any) => (c.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['on']);
    const input = await page
      .locator('#c input')
      .evaluate((i: HTMLInputElement) => ({ name: i.getAttribute('name'), form: i.form }));
    expect(input).toEqual({ name: null, form: null });
    await page.locator('#c input').click();
    expect(await all(page, 'viaProp')).toEqual([]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-checkbox form="other" name="cb" checked label="C"></empty-tortilla-checkbox></form>`,
    );
    expect(await all(page, 'cb', '#other')).toEqual(['on']);
    expect(await all(page, 'cb', '#f')).toEqual([]);
  });

  test('a prevented change puts the box back, shown and submitted', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" name="tos" indeterminate label="Accept"></empty-tortilla-checkbox>',
      ),
    );
    await page.evaluate(() =>
      document.addEventListener('emptyTortillaCheckboxChange', (e) => e.preventDefault()),
    );
    await page.locator('#c input').click();
    await expect(page.locator('#c input')).not.toBeChecked();
    expect(
      await page.locator('#c').evaluate((c: any) => ({
        checked: c.checked,
        indeterminate: c.indeterminate,
        native: c.querySelector('input').indeterminate,
      })),
    ).toEqual({ checked: false, indeterminate: true, native: true });
    expect(await all(page, 'tos')).toEqual([]);
  });

  test('no change event at load, nor for a write from script', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__n = 0;
      document.addEventListener('emptyTortillaCheckboxChange', () => (window as any).__n++);
    });
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" default-checked label="A"></empty-tortilla-checkbox>',
      ),
    );
    await page.locator('#c').evaluate((c: any) => (c.checked = false));
    await expect(page.locator('#c input')).not.toBeChecked();
    expect(await page.evaluate(() => (window as any).__n)).toBe(0);
  });

  test('form.reset() returns to defaultChecked and emits once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" name="tos" default-checked label="A"></empty-tortilla-checkbox>',
      ),
    );
    await page.locator('#c input').click();
    const events = await page.evaluate(() => {
      const seen: unknown[] = [];
      document.addEventListener('emptyTortillaCheckboxChange', (e: any) => seen.push(e.detail));
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(events).toEqual([true]);
    await expect(page.locator('#c input')).toBeChecked();
    expect(await all(page, 'tos')).toEqual(['on']);
  });

  test('required: an unchecked box is invalid with its message, anchored on the box', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" name="tos" required required-message="Acceptez" label="Terms"></empty-tortilla-checkbox>',
      ),
    );
    expect(
      await page.locator('#c').evaluate((el: any) => ({
        valid: el.checkValidity(),
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      })),
    ).toEqual({ valid: false, missing: true, message: 'Acceptez' });
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#c input')).toBeFocused();
    await page.locator('#c input').click();
    expect(await page.locator('#c').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('a read-only required box is submitted but never invalid', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" name="tos" required readonly label="Terms"></empty-tortilla-checkbox>',
      ),
    );
    expect(await page.locator('#c').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('a <label for> pointing at the host names the box, and clicking it flips the box', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<label for="c">Newsletter</label><empty-tortilla-checkbox id="c" name="n"></empty-tortilla-checkbox>',
      ),
    );
    await expect(page.getByRole('checkbox', { name: 'Newsletter' })).toBeVisible();
    await page.locator('label[for="c"]').click();
    await expect(page.locator('#c input')).toBeChecked();
    expect(await all(page, 'n')).toEqual(['on']);
  });

  test('a host aria-label moves onto the input', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-checkbox id="c" aria-label="Select row"></empty-tortilla-checkbox>',
      ),
    );
    await expect(page.getByRole('checkbox', { name: 'Select row' })).toBeVisible();
    expect(await page.locator('#c').getAttribute('aria-label')).toBeNull();
  });
});
