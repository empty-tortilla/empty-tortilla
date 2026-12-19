import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

test.describe('empty-tortilla-number-field — form integration', () => {
  test('value appears in FormData', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field name="qty" value="7" label="Qty"></empty-tortilla-number-field>',
      ),
    );
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('qty');
    });
    expect(formValue).toBe('7');
  });

  test('form.reset() restores initial value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field name="qty" value="3" label="Qty"></empty-tortilla-number-field>',
      ),
    );
    await page.locator('input[role="spinbutton"]').fill('99');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('input[role="spinbutton"]')).toHaveValue('3');
  });

  test('submits a plain number while showing it formatted in the locale', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field name="amount" value="1234.5" locale="de-DE" label="Amount"></empty-tortilla-number-field>',
      ),
    );
    const input = page.locator('input[role="spinbutton"]');
    await expect(input).toHaveValue('1.234,5');
    const read = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('#f')!).get('amount'),
      );
    expect(await read()).toBe('1234.5');
    await input.fill('2.000,25');
    expect(await read()).toBe('2000.25');
    await input.blur();
    await expect(input).toHaveValue('2.000,25');
  });
});

const formData = (page: import('@playwright/test').Page, id: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [id, name],
  );

test.describe('empty-tortilla-number-field — the host submits', () => {
  test('the inner input has no name and no form owner; a name set as a property submits', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-number-field id="n" label="Qty"></empty-tortilla-number-field>'),
    );
    await page.locator('#n').evaluate((el: any) => (el.name = 'qty'));
    await expect.poll(() => formData(page, 'f', 'qty')).toEqual(['']);
    await page.locator('input').fill('42');
    await expect.poll(() => formData(page, 'f', 'qty')).toEqual(['42']);
    const inner = await page.locator('#n input').evaluate((i: HTMLInputElement) => ({
      name: i.getAttribute('name'),
      form: i.form,
    }));
    expect(inner).toEqual({ name: null, form: null });
    // The composed text-field is in no form: one control, one entry.
    const count = await page.evaluate(
      () =>
        Array.from((document.getElementById('f') as HTMLFormElement).elements).filter((e) =>
          e.tagName.startsWith('EMPTY-TORTILLA'),
        ).length,
    );
    expect(count).toBe(1);
  });

  test('form="id" submits to that form; disabled submits nothing', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f">
         <empty-tortilla-number-field form="other" name="q" label="Q" value="5"></empty-tortilla-number-field>
         <empty-tortilla-number-field name="d" label="D" value="5" disabled></empty-tortilla-number-field>
       </form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['5']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
    expect(await formData(page, 'f', 'd')).toEqual([]);
  });

  test('typing is not clamped; out of range is rangeOverflow until committed', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field id="n" name="qty" min="10" max="100" label="Qty"></empty-tortilla-number-field>',
      ),
    );
    const input = page.locator('input');
    await input.fill('2');
    expect(await formData(page, 'f', 'qty')).toEqual(['2']);
    expect(
      await page
        .locator('#n')
        .evaluate((el: any) => [el.validity.rangeUnderflow, el.checkValidity()]),
    ).toEqual([true, false]);
    await input.blur();
    await expect(input).toHaveValue('10');
    expect(await formData(page, 'f', 'qty')).toEqual(['10']);
    expect(await page.locator('#n').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('text that is not a number is badInput, and submits ""', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field id="n" name="qty" value="4" label="Qty" locale="en-US"></empty-tortilla-number-field>',
      ),
    );
    await page.locator('input').fill('1e3');
    await page.locator('input').blur();
    await expect(page.locator('input')).toHaveValue('1e3');
    expect(await formData(page, 'f', 'qty')).toEqual(['']);
    expect(
      await page.locator('#n').evaluate((el: any) => [el.value, el.validity.badInput]),
    ).toEqual([null, true]);
  });

  test('reset returns to defaultValue and fires Change once; a prevented Change restores', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field name="n" label="N" default-value="3"></empty-tortilla-number-field>',
      ),
    );
    await expect(page.locator('input')).toHaveValue('3');
    await page.locator('input').fill('8');
    await page.locator('input').blur();
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-number-field')!;
      const seen: unknown[] = [];
      el.addEventListener('emptyTortillaNumberFieldChange', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual([3]);
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-number-field')!
        .addEventListener('emptyTortillaNumberFieldChange', (e) => e.preventDefault()),
    );
    await page.locator('input').fill('9');
    await page.locator('input').blur();
    await expect(page.locator('input')).toHaveValue('3');
    expect(await formData(page, 'f', 'n')).toEqual(['3']);
  });

  test('no event at load or for a programmatic write; the same value written back re-syncs', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaNumberFieldInput', 'emptyTortillaNumberFieldChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      '<empty-tortilla-number-field label="N" default-value="2"></empty-tortilla-number-field>',
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-number-field') as any).value = 7),
    );
    await expect(page.locator('input')).toHaveValue('7');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
    // A binding that rejects typing by writing the old value back.
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-number-field') as any;
      el.addEventListener('emptyTortillaNumberFieldInput', () => (el.value = 7));
    });
    await page.locator('input').press('End');
    await page.keyboard.type('5');
    await expect(page.locator('input')).toHaveValue('7');
  });

  test('Enter commits, fires Submit, then submits the form', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-number-field name="q" label="Q"></empty-tortilla-number-field>'),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__log = [];
      const el = document.querySelector('empty-tortilla-number-field')!;
      el.addEventListener('emptyTortillaNumberFieldChange', (e) =>
        w.__log.push(`change:${(e as CustomEvent).detail}`),
      );
      el.addEventListener('emptyTortillaNumberFieldSubmit', (e) =>
        w.__log.push(`submit:${(e as CustomEvent).detail}`),
      );
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        w.__log.push('form');
      });
    });
    await page.locator('input').fill('12');
    await page.locator('input').press('Enter');
    await expect
      .poll(() => page.evaluate(() => (window as any).__log))
      .toEqual(['change:12', 'submit:12', 'form']);
  });

  test('a <label for> pointing at the host names the spinbutton and focuses it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Outside</label><empty-tortilla-number-field id="ext"></empty-tortilla-number-field>`,
    );
    await expect(page.getByRole('spinbutton', { name: 'Outside' })).toBeVisible();
    await page.getByText('Outside').click();
    await expect(page.locator('#ext input')).toBeFocused();
  });

  test('required: valueMissing with requiredMessage', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-number-field id="n" name="n" label="N" required required-message="Combien ?"></empty-tortilla-number-field>',
      ),
    );
    const v = await page
      .locator('#n')
      .evaluate((el: any) => [el.checkValidity(), el.validity.valueMissing, el.validationMessage]);
    expect(v).toEqual([false, true, 'Combien ?']);
  });
});
