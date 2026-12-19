import { test, expect } from '../../../e2e-fixtures';
import { setContent, exposeInternals, submitNatively } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const options = `
  <option value="a">A</option>
  <option value="b">B</option>
`;

test.describe('empty-tortilla-select — form integration', () => {
  test('selected value appears in FormData', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select name="pick" value="b" label="Pick">${options}</empty-tortilla-select>`,
      ),
    );
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('pick');
    });
    expect(formValue).toBe('b');
  });

  test('invalid state makes form.reportValidity() return false', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select name="pick" invalid error-text="required" label="Pick">${options}</empty-tortilla-select>`,
      ),
    );
    const ok = await page.evaluate(() =>
      document.querySelector<HTMLFormElement>('#f')!.reportValidity(),
    );
    expect(ok).toBe(false);
  });
});

// Custom mode (`native={false}`, `multiple`): the host submits through ElementInternals.
const FRUIT = `
  <option value="a">Apple</option>
  <option value="b">Banana</option>
  <option value="c">Cherry</option>
`;
const entries = (page: import('@playwright/test').Page) =>
  page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>('#f')!)]);

test.describe('empty-tortilla-select — custom mode form value', () => {
  test('single: the initial value submits, and so does a value set from code', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select native="false" name="fruit" value="b" label="Fruit">${FRUIT}</empty-tortilla-select>`,
      ),
    );
    expect(await entries(page)).toEqual([['fruit', 'b']]);
    await page.locator('empty-tortilla-select').evaluate((el: any) => (el.value = 'c'));
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Cherry');
    expect(await entries(page)).toEqual([['fruit', 'c']]);
  });

  test('single: a name set as a property (no attribute) still submits', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select native="false" label="Fruit">${FRUIT}</empty-tortilla-select>`,
      ),
    );
    await page.locator('empty-tortilla-select').evaluate((el: any) => (el.name = 'viaProp'));
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await page.getByRole('option', { name: 'Banana' }).click();
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Banana');
    expect(await entries(page)).toEqual([['viaProp', 'b']]);
  });

  test('single: form.reset() restores the initial entry', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select native="false" name="fruit" value="b" label="Fruit">${FRUIT}</empty-tortilla-select>`,
      ),
    );
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await page.getByRole('option', { name: 'Apple' }).click();
    expect(await entries(page)).toEqual([['fruit', 'a']]);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Banana');
    expect(await entries(page)).toEqual([['fruit', 'b']]);
  });

  test('single: <option selected> seeds the value when none is given', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select native="false" name="fruit" label="Fruit">
          <option value="a">Apple</option><option value="c" selected>Cherry</option>
        </empty-tortilla-select>`,
      ),
    );
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Cherry');
    expect(await entries(page)).toEqual([['fruit', 'c']]);
  });

  test('multiple: an array value seeds the selection and the form value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select multiple name="ms" label="Fruit">${FRUIT}</empty-tortilla-select>`,
      ),
    );
    await page.locator('empty-tortilla-select').evaluate((el: any) => (el.value = ['a', 'b']));
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('2 of 3 selected');
    // The options render once the panel opens.
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(2);
    expect(await entries(page)).toEqual([
      ['ms', 'a'],
      ['ms', 'b'],
    ]);
  });

  test('multiple: <option selected> seeds the selection', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select multiple name="ms" label="Fruit">
          <option value="a" selected>Apple</option><option value="b">Banana</option><option value="c" selected>Cherry</option>
        </empty-tortilla-select>`,
      ),
    );
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('2 of 3 selected');
    expect(await entries(page)).toEqual([
      ['ms', 'a'],
      ['ms', 'c'],
    ]);
  });

  test('multiple: reset of an untouched select leaves it empty; after edits it restores the initial selection', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select multiple name="ms" label="Fruit" placeholder="None">${FRUIT}</empty-tortilla-select>
         <empty-tortilla-select multiple name="ms2" label="Fruit two">
           <option value="a" selected>Apple</option><option value="b">Banana</option>
         </empty-tortilla-select>`,
      ),
    );
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('[data-part="trigger-label"]').first()).toHaveText('None');
    expect(await entries(page)).toEqual([['ms2', 'a']]);

    await page.getByRole('combobox', { name: 'Fruit two' }).click();
    await page.getByRole('option', { name: 'Banana' }).click();
    await page.keyboard.press('Escape');
    expect(await entries(page)).toEqual([
      ['ms2', 'a'],
      ['ms2', 'b'],
    ]);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await entries(page)).toEqual([['ms2', 'a']]);
  });

  test('multiple: entries, value and the Change detail run in option order, not pick order', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-select multiple name="ms" label="Fruit">${FRUIT}</empty-tortilla-select>`,
      ),
    );
    await page.evaluate(() => {
      (window as any).details = [];
      document
        .querySelector('empty-tortilla-select')!
        .addEventListener('emptyTortillaSelectChange', (e) =>
          (window as any).details.push((e as CustomEvent).detail),
        );
    });
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await page.getByRole('option', { name: 'Cherry' }).click();
    await page.getByRole('option', { name: 'Apple' }).click();
    await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(2);
    expect(await page.evaluate(() => (window as any).details)).toEqual([['c'], ['a', 'c']]);
    expect(await page.locator('empty-tortilla-select').evaluate((el: any) => el.value)).toEqual([
      'a',
      'c',
    ]);
    expect(await entries(page)).toEqual([
      ['ms', 'a'],
      ['ms', 'c'],
    ]);
    // A script may write any order; the form still gets option order.
    await page.locator('empty-tortilla-select').evaluate((el: any) => (el.value = ['c', 'b']));
    expect(await entries(page)).toEqual([
      ['ms', 'b'],
      ['ms', 'c'],
    ]);
  });

  test('multiple: a select without a name submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(`<empty-tortilla-select multiple label="Fruit">${FRUIT}</empty-tortilla-select>`),
    );
    await page.getByRole('combobox', { name: 'Fruit' }).click();
    await page.getByRole('option', { name: 'Apple' }).click();
    await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(1);
    expect(await entries(page)).toEqual([]);
  });
});

test.describe('empty-tortilla-select — required in custom mode', () => {
  for (const mode of ['native="false"', 'multiple']) {
    test(`${mode}: an empty required select blocks the form, a selection releases it`, async ({
      page,
      browserName,
    }) => {
      await exposeInternals(page);
      await setContent(
        page,
        withinForm(
          `<empty-tortilla-select ${mode} required name="fruit" label="Fruit" required-message="Pick a fruit">${FRUIT}</empty-tortilla-select>`,
        ),
      );
      const result = await submitNatively(
        page,
        'empty-tortilla-select',
        '[data-part="trigger-button"]',
      );
      expect(result.submitted).toBe(false);
      expect(result.focusOnAnchor).toBe(true);
      expect(result.validationMessage).toBe('Pick a fruit');
      // Firefox logs "not focusable" for a custom element even when it focuses the anchor.
      if (browserName === 'chromium') expect(result.notFocusable).toBe(false);

      await page.getByRole('combobox', { name: 'Fruit' }).click();
      await page.getByRole('option', { name: 'Apple' }).click();
      await page.keyboard.press('Escape');
      const ok = await page.evaluate(() =>
        document.querySelector<HTMLFormElement>('#f')!.checkValidity(),
      );
      expect(ok).toBe(true);
    });

    test(`${mode}: validity follows a value set in code at once, not on the next render`, async ({
      page,
    }) => {
      await setContent(
        page,
        withinForm(
          `<empty-tortilla-select ${mode} required name="fruit" label="Fruit">${FRUIT}</empty-tortilla-select>`,
        ),
      );
      const seen = await page.evaluate((multiple) => {
        const el = document.querySelector('empty-tortilla-select') as any;
        const form = document.querySelector<HTMLFormElement>('#f')!;
        el.value = multiple ? ['a'] : 'a';
        const filled = form.checkValidity();
        el.value = multiple ? [] : '';
        return [filled, form.checkValidity()];
      }, mode === 'multiple');
      expect(seen).toEqual([true, false]);
    });
  }
});

test.describe('empty-tortilla-select — the host submits in both modes (2026-11-21)', () => {
  const OPTS = `<option value="a">Apple</option><option value="b">Banana</option><option value="c">Cherry</option>`;
  const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
    page.evaluate(
      ([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
      [name, form] as const,
    );

  for (const mode of ['', 'native="false"']) {
    test(`form="id" submits to that form, not the enclosing one ${mode || 'native'}`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<form id="other"></form>
         <form id="f"><empty-tortilla-select form="other" name="s" label="S" value="b" ${mode}>${OPTS}</empty-tortilla-select></form>`,
      );
      expect(await all(page, 's', 'other')).toEqual(['b']);
      expect(await all(page, 's', 'f')).toEqual([]);
    });
  }

  test('native: the inner <select> has no name and no form owner; a pick submits once', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-select id="s" label="S" value="a">${OPTS}</empty-tortilla-select></form>`,
    );
    await page.locator('#s').evaluate((el: any) => (el.name = 'fruit'));
    const inner = page.locator('select');
    expect(await inner.evaluate((el: HTMLSelectElement) => [el.name, el.form])).toEqual(['', null]);
    await inner.selectOption('c');
    await expect.poll(() => all(page, 'fruit')).toEqual(['c']);
  });

  test('native: a prevented Change puts the old option back; reset fires only on a change', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-select name="fruit" label="S" value="a">${OPTS}</empty-tortilla-select></form>`,
    );
    const seen = await page.evaluate(() => {
      const out: unknown[] = [];
      const el = document.querySelector('empty-tortilla-select')!;
      el.addEventListener('emptyTortillaSelectChange', (e) => {
        out.push((e as CustomEvent).detail);
        if ((e as CustomEvent).detail === 'b') e.preventDefault();
      });
      (window as any).__seen = out;
      return out;
    });
    expect(seen).toEqual([]);
    await page.locator('select').selectOption('b');
    await expect(page.locator('select')).toHaveValue('a');
    expect(await all(page, 'fruit')).toEqual(['a']);
    await page.locator('select').selectOption('c');
    await expect.poll(() => all(page, 'fruit')).toEqual(['c']);
    await page.evaluate(() => (document.getElementById('f') as HTMLFormElement).reset());
    await expect(page.locator('select')).toHaveValue('a');
    expect(await page.evaluate(() => (window as any).__seen)).toEqual(['b', 'c', 'a']);
  });

  test('required: an empty native select is invalid with its own message, at the <select>', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-select id="s" name="fruit" label="Fruit" placeholder="Pick" required required-message="Choisissez">${OPTS}</empty-tortilla-select><button>go</button></form>`,
    );
    const state = await page
      .locator('#s')
      .evaluate((el: any) => [el.checkValidity(), el.validity.valueMissing, el.validationMessage]);
    expect(state).toEqual([false, true, 'Choisissez']);
    expect(await all(page, 'fruit')).toEqual([]);
    await page.getByRole('button', { name: 'go' }).click();
    await expect(page.locator('select')).toBeFocused();
  });

  test('custom: a <label for> pointing at the host names the trigger', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Fruit</label><empty-tortilla-select id="ext" native="false" placeholder="Pick">${OPTS}</empty-tortilla-select>`,
    );
    await expect(page.getByRole('combobox', { name: 'Fruit' })).toBeVisible();
  });
});
