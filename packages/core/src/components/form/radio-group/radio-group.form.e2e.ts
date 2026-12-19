import { test, expect } from '../../../e2e-fixtures';
import { exposeInternals, moveElement, setContent, submitNatively } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const radios = `
  <empty-tortilla-radio value="a" label="A"></empty-tortilla-radio>
  <empty-tortilla-radio value="b" label="B"></empty-tortilla-radio>
`;

test.describe('empty-tortilla-radio-group — form integration', () => {
  test('selected radio value appears in FormData', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group name="pick" value="b" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('pick');
    });
    expect(formValue).toBe('b');
  });

  test('form.reset() returns to defaultValue', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group name="pick" value="a" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    const [, second] = await page.locator('input[type="radio"]').all();
    await second.click();
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('pick');
    });
    expect(formValue).toBe('a');
  });

  test('form.reset() leaves exactly one entry for a named group', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group name="pick" value="a" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.locator('input[type="radio"]').nth(1).click();
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    const all = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('pick'),
      );
    expect(await all()).toEqual(['a']);
    // And the next pick is the only entry: the host never submits a stale one of its own.
    await page.locator('input[type="radio"]').nth(1).click();
    expect(await all()).toEqual(['b']);
  });

  test('required with no choice fails validation (valueMissing) until a radio is picked', async ({
    page,
  }) => {
    await exposeInternals(page);
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="pick" label="Pick" required>${radios}</empty-tortilla-radio-group>`,
      ),
    );
    const read = () =>
      page.evaluate(() => ({
        form: document.querySelector<HTMLFormElement>('#f')!.checkValidity(),
        missing: (document.querySelector('#g') as any).__internals.validity.valueMissing as boolean,
      }));
    expect(await read()).toEqual({ form: false, missing: true });
    await page.locator('input[type="radio"]').nth(1).click();
    expect(await read()).toEqual({ form: true, missing: false });
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await read()).toEqual({ form: false, missing: true });
  });

  test('required: a blocked native submit focuses the first radio with the required message', async ({
    page,
    browserName,
  }) => {
    await exposeInternals(page);
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="pick" label="Pick" required required-message="Pick one">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    const r = await submitNatively(page, '#g', 'input[value="a"]');
    expect(r).toMatchObject({
      submitted: false,
      focusInHost: true,
      focusOnAnchor: true,
      validationMessage: 'Pick one',
    });
    // Firefox focuses the anchor too, but still logs the host as "not focusable".
    if (browserName === 'chromium') expect(r.notFocusable).toBe(false);
  });

  test('required does not block a disabled group, nor put a marker on each radio', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="pick" label="Pick" required disabled>${radios}</empty-tortilla-radio-group>`,
      ),
    );
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity()),
    ).toBe(true);
    await expect(page.locator('empty-tortilla-radio [data-part="required-indicator"]')).toHaveCount(
      0,
    );
  });

  test('an unnamed group submits nothing, yet its radios still group', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<input name="agree" value="on" /><empty-tortilla-radio-group id="g" label="Pick" value="a">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    const keys = () =>
      page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>('#f')!).keys()]);
    expect(await keys()).toEqual(['agree']);
    const inputs = page.locator('input[type="radio"]');
    await inputs.nth(1).click();
    await expect(inputs.nth(0)).not.toBeChecked();
    await expect(inputs.nth(1)).toBeChecked();
    await inputs.nth(1).press('ArrowUp');
    await expect(inputs.nth(0)).toBeChecked();
    await expect(inputs.nth(0)).toBeFocused();
    await expect(page.locator('#g')).toHaveJSProperty('value', 'a');
    await inputs.nth(1).click();
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(inputs.nth(0)).toBeChecked();
    expect(await keys()).toEqual(['agree']);
  });

  test('required, with its radios added after load: a blocked submit still focuses the first', async ({
    page,
    browserName,
  }) => {
    // Options fetched asynchronously: the group renders empty, the radios arrive later.
    await exposeInternals(page);
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="p" label="Pick" required required-message="Pick one"></empty-tortilla-radio-group>`,
      ),
    );
    await page.evaluate((html) => {
      document.querySelector('#g')!.insertAdjacentHTML('beforeend', html);
    }, radios);
    await expect(page.locator('#g input[type="radio"]')).toHaveCount(2);
    const r = await submitNatively(page, '#g', 'input[value="a"]');
    expect(r).toMatchObject({
      submitted: false,
      focusOnAnchor: true,
      validationMessage: 'Pick one',
    });
    if (browserName === 'chromium') expect(r.notFocusable).toBe(false);
    // The late radios are the group's too: they carry the group's name and submit. (Set by
    // prop: headless Firefox drops the first click after its validation popup.)
    await page.evaluate(() => {
      (document.querySelector('#g') as HTMLElement & { value?: string }).value = 'b';
    });
    const entries = () =>
      page.evaluate(() => [
        ...new FormData(document.querySelector<HTMLFormElement>('#f')!).entries(),
      ]);
    await expect.poll(entries).toEqual([['p', 'b']]);
  });

  test('a value set after load checks its radio', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="pick" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.evaluate(() => {
      (document.querySelector('#g') as HTMLElement & { value?: string }).value = 'b';
    });
    await expect(page.locator('input[value="b"]')).toBeChecked();
    await expect(page.locator('input[value="a"]')).not.toBeChecked();
  });

  test('a name given after load reaches the radios, so the preset value submits', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" label="Pick" value="a">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    const entries = () =>
      page.evaluate(() => [
        ...new FormData(document.querySelector<HTMLFormElement>('#f')!).entries(),
      ]);
    expect(await entries()).toEqual([]);
    await page.evaluate(() => {
      (document.querySelector('#g') as HTMLElement & { name?: string }).name = 'pick';
    });
    await expect.poll(entries).toEqual([['pick', 'a']]);
  });

  test('an unnamed group in a disabled fieldset still disables its radios', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<fieldset disabled><empty-tortilla-radio-group label="Pick">${radios}</empty-tortilla-radio-group></fieldset>`,
      ),
    );
    await expect(page.locator('input[type="radio"]').first()).toBeDisabled();
  });
});

test.describe('empty-tortilla-radio-group — value after load and late radios', () => {
  const C = `<empty-tortilla-radio value="c" label="C"></empty-tortilla-radio>`;

  test('setting value after load checks that radio and submits it', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group name="pick" value="a" label="Pick">${radios}${C}</empty-tortilla-radio-group>`,
      ),
    );
    await page.locator('empty-tortilla-radio-group').evaluate((g: any) => (g.value = 'c'));
    await expect(page.locator('input[type="radio"]').nth(2)).toBeChecked();
    await expect(page.locator('input[type="radio"]').nth(0)).not.toBeChecked();
    const fd = await page.evaluate(() =>
      new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll('pick'),
    );
    expect(fd).toEqual(['c']);
  });

  test('a radio appended after load is adopted: in the set, checked, inside the group, arrow-reachable', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group name="pick" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.locator('empty-tortilla-radio-group').evaluate((g: any) => {
      g.value = 'c';
      const r = document.createElement('empty-tortilla-radio');
      r.setAttribute('value', 'c');
      r.setAttribute('label', 'C');
      g.appendChild(r);
    });
    const c = page.locator('input[type="radio"]').nth(2);
    await expect(c).toBeChecked();
    // The inner radios share the set's name (not the group's `name`: the group submits).
    const setName = await page.locator('input[type="radio"]').nth(0).getAttribute('name');
    expect(setName).toBeTruthy();
    await expect(c).toHaveAttribute('name', setName!);
    expect(
      await page.evaluate(
        () =>
          !!document
            .querySelector('empty-tortilla-radio[value="c"]')!
            .closest('[role="radiogroup"]'),
      ),
    ).toBe(true);
    // Down from its neighbour, not Up from the first: the set is the browser's own, and
    // Safari's native radios stop at the ends where Chromium and Firefox wrap.
    await page.locator('input[type="radio"]').nth(1).focus();
    await page.keyboard.press('ArrowDown');
    await expect(c).toBeFocused();
  });

  test('after the group is moved, a radio appended to it is still adopted into the set', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group name="pick" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await moveElement(page, 'empty-tortilla-radio-group');
    await page.locator('empty-tortilla-radio-group').evaluate((g: any) => {
      const r = document.createElement('empty-tortilla-radio');
      r.setAttribute('value', 'c');
      r.setAttribute('label', 'C');
      g.appendChild(r);
    });
    const setName = await page.locator('input[type="radio"]').nth(0).getAttribute('name');
    expect(setName).toBeTruthy();
    await expect(page.locator('input[type="radio"]').nth(2)).toHaveAttribute('name', setName!);
    await page.locator('input[type="radio"]').nth(2).check();
    expect(await page.locator('empty-tortilla-radio-group').evaluate((g: any) => g.value)).toBe(
      'c',
    );
  });
});

test.describe('empty-tortilla-radio-group — the host submits', () => {
  const all = (page: import('@playwright/test').Page, name: string, form = '#f') =>
    page.evaluate(([n, f]) => new FormData(document.querySelector<HTMLFormElement>(f)!).getAll(n), [
      name,
      form,
    ] as const);

  test('a rejected pick leaves the previous radio checked, shown and submitted', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="size" value="a" label="Size">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.evaluate(() =>
      document.addEventListener('emptyTortillaRadioGroupChange', (e) => e.preventDefault()),
    );
    await page.getByRole('radio', { name: 'B' }).click();
    await expect(page.getByRole('radio', { name: 'A' })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'B' })).not.toBeChecked();
    expect(await page.locator('#g').evaluate((g: any) => g.value)).toBe('a');
    expect(await all(page, 'size')).toEqual(['a']);
  });

  test('a consumer writing the old value back in the change handler also restores it', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="size" value="a" label="Size">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.evaluate(() =>
      document.addEventListener(
        'emptyTortillaRadioGroupChange',
        (e) => ((e.target as any).value = 'a'),
      ),
    );
    await page.getByRole('radio', { name: 'B' }).click();
    await expect(page.getByRole('radio', { name: 'A' })).toBeChecked();
    expect(await all(page, 'size')).toEqual(['a']);
  });

  test('a name set as a property submits; the radios have no form owner', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" value="b" label="Pick">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.locator('#g').evaluate((g: any) => (g.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['b']);
    expect(
      await page.evaluate(() =>
        Array.from(document.querySelectorAll('empty-tortilla-radio input')).map((i: any) => i.form),
      ),
    ).toEqual([null, null]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form><form id="f"><empty-tortilla-radio-group form="other" name="p" value="a" label="P">${radios}</empty-tortilla-radio-group></form>`,
    );
    expect(await all(page, 'p', '#other')).toEqual(['a']);
    expect(await all(page, 'p', '#f')).toEqual([]);
  });

  test('no change event at load, nor for a write from script; a reset emits once', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__seen = [];
      document.addEventListener('emptyTortillaRadioGroupChange', (e: any) =>
        (window as any).__seen.push(e.detail),
      );
    });
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="p" default-value="a" label="P">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await page.locator('#g').evaluate((g: any) => (g.value = 'b'));
    await expect(page.getByRole('radio', { name: 'B' })).toBeChecked();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.getByRole('radio', { name: 'A' })).toBeChecked();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual(['a']);
  });

  test('a radio authored checked is the start value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="p" label="P"><empty-tortilla-radio value="a" label="A"></empty-tortilla-radio><empty-tortilla-radio value="b" label="B" checked></empty-tortilla-radio></empty-tortilla-radio-group>`,
      ),
    );
    expect(await page.locator('#g').evaluate((g: any) => g.value)).toBe('b');
    expect(await all(page, 'p')).toEqual(['b']);
  });

  test('a host aria-label names the radiogroup', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" aria-label="Shipping">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    await expect(page.getByRole('radiogroup', { name: 'Shipping' })).toBeVisible();
    expect(await page.locator('#g').getAttribute('aria-label')).toBeNull();
  });

  test('the host has the validity API: invalid is a custom error with errorText', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-radio-group id="g" name="p" value="a" invalid error-text="Non" label="P">${radios}</empty-tortilla-radio-group>`,
      ),
    );
    expect(
      await page.locator('#g').evaluate((g: any) => ({
        valid: g.checkValidity(),
        custom: g.validity.customError,
        message: g.validationMessage,
      })),
    ).toEqual({ valid: false, custom: true, message: 'Non' });
  });
});
