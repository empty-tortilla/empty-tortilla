import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (attrs: string) => `
  <form id="f">
    <empty-tortilla-color-picker id="c" label="Accent" ${attrs}></empty-tortilla-color-picker>
    <button type="submit">submit</button>
  </form>
`;

const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
  page.evaluate(
    ([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [name, form],
  );

const area = (page: import('@playwright/test').Page) => page.locator('[data-part="gradient"]');

test.describe('empty-tortilla-color-picker — form integration', () => {
  test('a name set as a property submits the hex once', async ({ page }) => {
    await setContent(page, withinForm(`value="#3b82f6"`));
    await page.locator('#c').evaluate((c: any) => (c.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['#3b82f6']);
    // The composed controls submit nothing of their own.
    const named = await page
      .locator('#c input, #c empty-tortilla-slider, #c empty-tortilla-toggle-group')
      .evaluateAll((els) => els.filter((e) => e.getAttribute('name')).length);
    expect(named).toBe(0);
    expect(await page.locator('[data-part="hex-input"]').evaluate((i: any) => i.form)).toBeNull();
  });

  test('a key commits: the form follows, Input then Change carry the hex', async ({ page }) => {
    await setContent(page, withinForm(`name="col" value="#000000"`));
    const log = await page.locator('#c').evaluateHandle((c) => {
      const out: string[] = [];
      for (const n of ['Input', 'Change'])
        c.addEventListener(`emptyTortillaColorPicker${n}`, (e) =>
          out.push(`${n}:${(e as CustomEvent).detail}`),
        );
      return out;
    });
    await area(page).focus();
    await page.keyboard.press('PageUp');
    expect(await log.jsonValue()).toEqual(['Input:#ffffff', 'Change:#ffffff']);
    expect(await all(page, 'col')).toEqual(['#ffffff']);
  });

  test('a drag fires Input on each move and one Change on release', async ({ page }) => {
    await setContent(page, withinForm(`name="col" value="#ff0000"`));
    const log = await page.locator('#c').evaluateHandle((c) => {
      const out: string[] = [];
      for (const n of ['Input', 'Change'])
        c.addEventListener(`emptyTortillaColorPicker${n}`, () => out.push(n));
      return out;
    });
    const box = (await area(page).boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    expect((await log.jsonValue()).filter((n) => n === 'Change')).toEqual([]);
    await page.mouse.up();
    const events = await log.jsonValue();
    expect(events.filter((n) => n === 'Input').length).toBeGreaterThan(1);
    expect(events.filter((n) => n === 'Change')).toEqual(['Change']);
    expect(events.at(-1)).toBe('Change');
  });

  test('a prevented Change puts the colour back, in the field and the form', async ({ page }) => {
    await setContent(page, withinForm(`name="col" value="#000000"`));
    await page
      .locator('#c')
      .evaluate((c) =>
        c.addEventListener('emptyTortillaColorPickerChange', (e) => e.preventDefault()),
      );
    await area(page).focus();
    await page.keyboard.press('PageUp');
    await expect(page.locator('[data-part="hex-input"]')).toHaveValue('#000000');
    expect(await all(page, 'col')).toEqual(['#000000']);
    expect(await page.locator('#c').evaluate((c: any) => c.value)).toBe('#000000');
  });

  test('the old value written back after a change re-syncs the controls', async ({ page }) => {
    await setContent(page, withinForm(`name="col" value="#000000"`));
    await page
      .locator('#c')
      .evaluate((c: any) =>
        c.addEventListener('emptyTortillaColorPickerChange', () => (c.value = '#000000')),
      );
    await area(page).focus();
    await page.keyboard.press('PageUp');
    await expect(page.locator('[data-part="hex-input"]')).toHaveValue('#000000');
    expect(await all(page, 'col')).toEqual(['#000000']);
  });

  test('form.reset() returns to the loaded colour without default-value', async ({ page }) => {
    await setContent(page, withinForm(`name="col" value="#ff0000"`));
    await area(page).focus();
    await page.keyboard.press('PageDown');
    expect(await all(page, 'col')).toEqual(['#000000']);
    await page.evaluate(() => (document.getElementById('f') as HTMLFormElement).reset());
    expect(await all(page, 'col')).toEqual(['#ff0000']);
    await expect(page.locator('[data-part="hex-input"]')).toHaveValue('#ff0000');
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-color-picker form="other" name="col" value="#00ff00" label="C"></empty-tortilla-color-picker></form>`,
    );
    expect(await all(page, 'col', 'other')).toEqual(['#00ff00']);
    expect(await all(page, 'col', 'f')).toEqual([]);
  });

  test('disabled submits nothing; read-only submits', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-color-picker name="a" value="#ff0000" disabled label="A"></empty-tortilla-color-picker>
        <empty-tortilla-color-picker name="b" value="#ff0000" readonly invalid label="B"></empty-tortilla-color-picker>
      </form>`,
    );
    expect(await all(page, 'a')).toEqual([]);
    expect(await all(page, 'b')).toEqual(['#ff0000']);
    expect(
      await page
        .locator('empty-tortilla-color-picker[name="b"]')
        .evaluate((c: any) => c.checkValidity()),
    ).toBe(true);
    await expect(page.locator('empty-tortilla-color-picker[name="a"]')).toHaveAttribute(
      'disabled',
      '',
    );
  });

  test('invalid: the host fails validation with errorText, anchored on the area', async ({
    page,
  }) => {
    await setContent(page, withinForm(`name="col" invalid error-text="Pick a brand colour"`));
    expect(
      await page.locator('#c').evaluate((c: any) => ({
        valid: c.checkValidity(),
        message: c.validationMessage,
      })),
    ).toEqual({ valid: false, message: 'Pick a brand colour' });
    await page.locator('button[type="submit"]').click();
    await expect(area(page)).toBeFocused();
    await expect(page.locator('[data-part="hex-input"]')).toHaveAttribute('aria-invalid', 'true');
  });

  test('a refused hex is announced and the field shows the kept colour', async ({ page }) => {
    await setContent(page, withinForm(`name="col" value="#ff0000"`));
    const input = page.locator('[data-part="hex-input"]');
    await input.fill('#zzzzzz');
    await input.press('Enter');
    await expect(input).toHaveValue('#ff0000');
    await expect(page.locator('[data-part="status"]')).toHaveText(
      '#zzzzzz is not a hex colour; kept #ff0000',
    );
    expect(await all(page, 'col')).toEqual(['#ff0000']);
  });

  test('a <label for> pointing at the host names the picker and focuses the area', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="c2" id="brand">Brand colour</label>
       <empty-tortilla-color-picker id="c2"></empty-tortilla-color-picker>`,
    );
    await expect(page.getByRole('group', { name: 'Brand colour' })).toBeVisible();
    await page.locator('label[for="c2"]').click();
    await expect(area(page)).toBeFocused();
  });

  test('no event fires at load', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const n of ['Input', 'Change'])
        document.addEventListener(`emptyTortillaColorPicker${n}`, () =>
          (window as any).__events.push(n),
        );
    });
    await setContent(page, withinForm(`name="col" default-value="#123456" swatches="#123456"`));
    expect(await all(page, 'col')).toEqual(['#123456']);
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('the hex field reads left to right on an RTL page', async ({ page }) => {
    await setContent(page, `<div dir="rtl">${withinForm(`value="#ff0000"`)}</div>`);
    await expect(page.locator('[data-part="hex-input"]')).toHaveAttribute('dir', 'ltr');
  });
});
