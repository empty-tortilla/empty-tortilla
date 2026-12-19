import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const formData = (page: import('@playwright/test').Page, id: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [id, name],
  );

test.describe('empty-tortilla-editable — the host submits', () => {
  test('a name set as a property submits; the editor has no name and no form owner', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-editable id="e" label="Title" value="One"></empty-tortilla-editable>',
      ),
    );
    await page.locator('#e').evaluate((el: any) => (el.name = 'title'));
    await expect.poll(() => formData(page, 'f', 'title')).toEqual(['One']);
    await page.locator('[data-part="display"]').click();
    const inner = await page.locator('#e input').evaluate((i: HTMLInputElement) => ({
      name: i.getAttribute('name'),
      form: i.form,
    }));
    expect(inner).toEqual({ name: null, form: null });
    await page.locator('#e input').fill('Two');
    await page.locator('#e input').press('Enter');
    await expect.poll(() => formData(page, 'f', 'title')).toEqual(['Two']);
  });

  test('disabled submits nothing; read-only submits and is never invalid', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-editable name="d" label="Off" value="x" disabled></empty-tortilla-editable>
        <empty-tortilla-editable id="r" name="r" label="Locked" readonly required></empty-tortilla-editable>`),
    );
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['']);
    expect(await page.locator('#r').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-editable form="other" name="q" label="Q" value="v"></empty-tortilla-editable></form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['v']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
  });

  test('required blocks the submit with its own message, focusing the read view', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-editable id="t" name="t" label="Title" required required-message="Donnez un titre"></empty-tortilla-editable>',
      ),
    );
    const state = await page.locator('#t').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(state).toEqual({ valid: false, missing: true, message: 'Donnez un titre' });
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#t [data-part="display"]')).toBeFocused();
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-editable name="t" label="T" default-value="start"></empty-tortilla-editable>',
      ),
    );
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('typed');
    await page.locator('[data-part="input"]').press('Enter');
    expect(await formData(page, 'f', 't')).toEqual(['typed']);
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-editable')!;
      const seen: string[] = [];
      el.addEventListener('emptyTortillaEditableChange', (e) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['start']);
    await expect(page.locator('[data-part="display"]')).toHaveText('start');
    expect(await formData(page, 'f', 't')).toEqual(['start']);
  });

  test('a prevented Change keeps the committed text', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-editable name="t" label="T" value="first"></empty-tortilla-editable>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-editable')!
        .addEventListener('emptyTortillaEditableChange', (e) => e.preventDefault()),
    );
    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('second');
    await page.locator('[data-part="input"]').press('Enter');
    await expect(page.locator('[data-part="display"]')).toHaveText('first');
    expect(await formData(page, 'f', 't')).toEqual(['first']);
  });

  test('no event at load, and none for a programmatic write', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaEditableChange', 'emptyTortillaEditableEdit'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      '<empty-tortilla-editable label="T" default-value="a" default-editing></empty-tortilla-editable>',
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-editable') as any).value = 'b'),
    );
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('editing set from outside: true opens on the value, false commits the draft', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-editable name="t" label="T" value="Draft"></empty-tortilla-editable>',
      ),
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-editable') as any).editing = true),
    );
    await expect(page.locator('[data-part="input"]')).toHaveValue('Draft');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="display"]')).toHaveText('Draft');
    expect(await formData(page, 'f', 't')).toEqual(['Draft']);

    await page.locator('[data-part="display"]').click();
    await page.locator('[data-part="input"]').fill('Two');
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-editable') as any).editing = false),
    );
    await expect(page.locator('[data-part="display"]')).toHaveText('Two');
    expect(await formData(page, 'f', 't')).toEqual(['Two']);
  });

  test('a <label for> pointing at the host names the read view and focuses it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-editable id="ext" value="Q3"></empty-tortilla-editable>`,
    );
    await expect(page.getByRole('button', { name: 'Outside label Q3' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext [data-part="display"]')).toBeFocused();
  });

  test('a restored state puts the text back, with no event', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-editable name="t" label="T"></empty-tortilla-editable>'),
    );
    const fired = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-editable') as any;
      let n = 0;
      el.addEventListener('emptyTortillaEditableChange', () => n++);
      el.formStateRestoreCallback(JSON.stringify(['restored']), 'restore');
      return n;
    });
    expect(fired).toBe(0);
    await expect(page.locator('[data-part="display"]')).toHaveText('restored');
  });
});
