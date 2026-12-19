import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const items = `
  <empty-tortilla-toggle-group-item value="bold" label="Bold"></empty-tortilla-toggle-group-item>
  <empty-tortilla-toggle-group-item value="italic" label="Italic"></empty-tortilla-toggle-group-item>
  <empty-tortilla-toggle-group-item value="a,b" label="Comma"></empty-tortilla-toggle-group-item>`;

const withinForm = (attrs: string) => `
  <form id="f">
    <empty-tortilla-toggle-group id="g" aria-label="Format" ${attrs}>${items}</empty-tortilla-toggle-group>
    <button type="submit">submit</button>
  </form>
`;

const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
  page.evaluate(
    ([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [name, form],
  );

const button = (page: import('@playwright/test').Page, value: string) =>
  page.locator(`empty-tortilla-toggle-group-item[value="${value}"] button`);

test.describe('empty-tortilla-toggle-group — form integration', () => {
  test('multiple submits one entry per value, a comma inside a value included', async ({
    page,
  }) => {
    await setContent(page, withinForm(`type="multiple" name="fmt" value='["bold","a,b"]'`));
    expect(await all(page, 'fmt')).toEqual(['bold', 'a,b']);
    await button(page, 'italic').click();
    expect(await all(page, 'fmt')).toEqual(['bold', 'a,b', 'italic']);
  });

  test('single submits its one value, which the user cannot clear; nothing selected submits nothing', async ({
    page,
  }) => {
    await setContent(page, withinForm(`name="fmt" value="italic"`));
    expect(await all(page, 'fmt')).toEqual(['italic']);
    // A radio group: the selected item pressed again stays selected.
    await button(page, 'italic').click();
    expect(await all(page, 'fmt')).toEqual(['italic']);
    await setContent(page, withinForm(`name="fmt"`));
    expect(await all(page, 'fmt')).toEqual([]);
  });

  test('single with deselectable: the selected item pressed again submits nothing', async ({
    page,
  }) => {
    await setContent(page, withinForm(`name="fmt" value="italic" deselectable`));
    expect(await all(page, 'fmt')).toEqual(['italic']);
    await button(page, 'italic').click();
    expect(await all(page, 'fmt')).toEqual([]);
  });

  test('a name set as a property submits, and the items carry no name', async ({ page }) => {
    await setContent(page, withinForm(`type="multiple" value="bold"`));
    await page.locator('#g').evaluate((g: any) => (g.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['bold']);
    expect(
      await page
        .locator('empty-tortilla-toggle-group button')
        .evaluateAll((bs) => bs.map((b) => b.getAttribute('name'))),
    ).toEqual([null, null, null]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-toggle-group form="other" name="fmt" value="bold" aria-label="F">${items}</empty-tortilla-toggle-group></form>`,
    );
    expect(await all(page, 'fmt', 'other')).toEqual(['bold']);
    expect(await all(page, 'fmt', 'f')).toEqual([]);
  });

  test('disabled submits nothing; read-only submits', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-toggle-group name="a" value="bold" disabled aria-label="A">${items}</empty-tortilla-toggle-group>
        <empty-tortilla-toggle-group name="b" value="bold" readonly required aria-label="B">${items}</empty-tortilla-toggle-group>
        <fieldset disabled><empty-tortilla-toggle-group name="c" value="bold" aria-label="C">${items}</empty-tortilla-toggle-group></fieldset>
      </form>`,
    );
    expect(await all(page, 'a')).toEqual([]);
    expect(await all(page, 'b')).toEqual(['bold']);
    expect(await all(page, 'c')).toEqual([]);
  });

  test('form.reset() returns to the loaded value and fires Change once', async ({ page }) => {
    await setContent(page, withinForm(`type="multiple" name="fmt" value="italic"`));
    const changes = await page.locator('#g').evaluateHandle((g) => {
      const log: unknown[] = [];
      g.addEventListener('emptyTortillaToggleGroupChange', (e) =>
        log.push((e as CustomEvent).detail),
      );
      return log;
    });
    await button(page, 'bold').click();
    await page.evaluate(() => (document.getElementById('f') as HTMLFormElement).reset());
    await page.evaluate(() => (document.getElementById('f') as HTMLFormElement).reset());
    expect(await all(page, 'fmt')).toEqual(['italic']);
    expect(await changes.jsonValue()).toEqual([['italic', 'bold'], ['italic']]);
    await expect(button(page, 'bold')).toHaveAttribute('aria-pressed', 'false');
  });

  test('a prevented Change puts the selection back, in the items and the form', async ({
    page,
  }) => {
    await setContent(page, withinForm(`name="fmt" value="bold"`));
    await page
      .locator('#g')
      .evaluate((g) =>
        g.addEventListener('emptyTortillaToggleGroupChange', (e) => e.preventDefault()),
      );
    await button(page, 'italic').click();
    await expect(button(page, 'bold')).toHaveAttribute('aria-checked', 'true');
    await expect(button(page, 'italic')).toHaveAttribute('aria-checked', 'false');
    expect(await all(page, 'fmt')).toEqual(['bold']);
  });

  test('the event detail written back as `value` round-trips (no comma string)', async ({
    page,
  }) => {
    await setContent(page, withinForm(`type="multiple" name="fmt" value="bold"`));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page
      .locator('#g')
      .evaluate((g: any) =>
        g.addEventListener(
          'emptyTortillaToggleGroupChange',
          (e: CustomEvent) => (g.value = e.detail),
        ),
      );
    await button(page, 'a,b').click();
    expect(await page.locator('#g').evaluate((g: any) => g.value)).toEqual(['bold', 'a,b']);
    expect(await all(page, 'fmt')).toEqual(['bold', 'a,b']);
    expect(errors).toEqual([]);
  });

  test('required: an empty group is invalid with its message, anchored on the Tab stop', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`name="fmt" required required-message="Choisissez un style"`),
    );
    const state = () =>
      page.locator('#g').evaluate((el: any) => ({
        valid: el.checkValidity(),
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      }));
    expect(await state()).toEqual({
      valid: false,
      missing: true,
      message: 'Choisissez un style',
    });
    await expect(page.getByRole('radiogroup', { name: 'Format' })).toHaveAttribute(
      'aria-required',
      'true',
    );
    await page.locator('button[type="submit"]').click();
    await expect(button(page, 'bold')).toBeFocused();
    // Then pick with the keyboard on the control the blocked submit focused: Firefox's own
    // validation bubble swallows the next pointer click, on native controls too.
    await page.keyboard.press('Space');
    expect((await state()).valid).toBe(true);
  });

  test('a <label for> pointing at the host names the group and focuses its Tab stop', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="g2">Text style</label>
       <empty-tortilla-toggle-group id="g2" value="italic">${items}</empty-tortilla-toggle-group>`,
    );
    await expect(page.getByRole('radiogroup', { name: 'Text style' })).toBeVisible();
    await page.locator('label').click();
    await expect(button(page, 'italic')).toBeFocused();
  });

  test('a host aria-label moves onto the radiogroup', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-toggle-group id="g3" aria-label="Alignment">${items}</empty-tortilla-toggle-group>`,
    );
    expect(await page.locator('#g3').getAttribute('aria-label')).toBeNull();
    await expect(page.getByRole('radiogroup', { name: 'Alignment' })).toBeVisible();
  });

  test('no event fires at load', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__changes = [];
      document.addEventListener('emptyTortillaToggleGroupChange', (e) =>
        (window as any).__changes.push((e as CustomEvent).detail),
      );
    });
    await setContent(page, withinForm(`type="multiple" name="fmt" default-value="bold,italic"`));
    expect(await all(page, 'fmt')).toEqual(['bold', 'italic']);
    expect(await page.evaluate(() => (window as any).__changes)).toEqual([]);
  });
});
