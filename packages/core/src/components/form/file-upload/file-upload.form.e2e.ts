import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/** The host submits the accepted files: name as a property, form="id", reset, validity. */
const FORM = (attrs = '', extra = '') => `
  <form id="f">
    <empty-tortilla-file-upload id="fu" label="Attachments" multiple ${attrs}></empty-tortilla-file-upload>
    <button type="submit">Send</button>
  </form>
  ${extra}`;

const add = (page: Page, names: string[]) =>
  page.evaluate(async (list) => {
    const el = document.querySelector('#fu') as any;
    await el.addFiles(list.map((n) => new File(['x'], n, { type: 'text/plain' })));
  }, names);

const submitted = (page: Page, form: string, name: string) =>
  page.evaluate(
    ([f, n]) =>
      new FormData(document.querySelector<HTMLFormElement>(f)!)
        .getAll(n)
        .map((v) => (typeof v === 'string' ? `string:${v}` : (v as File).name)),
    [form, name],
  );

test.describe('empty-tortilla-file-upload — form integration', () => {
  test('a name set as a property submits one File entry per accepted file', async ({ page }) => {
    await setContent(page, FORM());
    await page.locator('#fu').evaluate((el: any) => (el.name = 'docs'));
    expect(await submitted(page, '#f', 'docs')).toEqual([]);
    await add(page, ['a.txt', 'b.txt']);
    await expect.poll(() => submitted(page, '#f', 'docs')).toEqual(['a.txt', 'b.txt']);
    // The inner file input is never a second submitter.
    const input = await page.locator('#fu input[type="file"]').evaluate((i: HTMLInputElement) => ({
      name: i.getAttribute('name'),
      form: i.form,
    }));
    expect(input).toEqual({ name: null, form: null });
  });

  test('form="id" submits with that form, not the ancestor', async ({ page }) => {
    await setContent(page, `<form id="g"></form>${FORM('name="docs" form="g"')}`);
    await add(page, ['a.txt']);
    await expect.poll(() => submitted(page, '#g', 'docs')).toEqual(['a.txt']);
    expect(await submitted(page, '#f', 'docs')).toEqual([]);
  });

  test('disabled submits nothing; read-only submits and is never invalid', async ({ page }) => {
    await setContent(page, FORM('name="docs" required'));
    await add(page, ['a.txt']);
    await page.locator('#fu').evaluate((el: any) => (el.disabled = true));
    await expect.poll(() => submitted(page, '#f', 'docs')).toEqual([]);
    await page.locator('#fu').evaluate((el: any) => {
      el.disabled = false;
      el.readonly = true;
      el.value = [];
    });
    const valid = await page.evaluate(() =>
      (document.querySelector('#f') as HTMLFormElement).checkValidity(),
    );
    expect(valid).toBe(true);
  });

  test('required and invalid block the form through the host validity API', async ({ page }) => {
    await setContent(page, FORM('name="docs" required required-message="Attach your CV"'));
    const state = () =>
      page.locator('#fu').evaluate((el: any) => ({
        valid: el.checkValidity(),
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      }));
    expect(await state()).toEqual({ valid: false, missing: true, message: 'Attach your CV' });
    await add(page, ['cv.pdf']);
    await expect.poll(async () => (await state()).valid).toBe(true);
    await page.locator('#fu').evaluate((el: any) => {
      el.invalid = true;
      el.errorText = 'Too old';
    });
    await expect.poll(state).toEqual({ valid: false, missing: false, message: 'Too old' });
  });

  test('a form reset empties the list and fires Change once; nothing fires at load', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).changes = [];
      document.addEventListener('emptyTortillaFileUploadChange', (e) =>
        (window as any).changes.push((e as CustomEvent<File[]>).detail.length),
      );
    });
    await setContent(page, FORM('name="docs"'));
    expect(await page.evaluate(() => (window as any).changes)).toEqual([]);
    await add(page, ['a.txt']);
    await page.evaluate(() => (document.querySelector('#f') as HTMLFormElement).reset());
    await expect.poll(() => submitted(page, '#f', 'docs')).toEqual([]);
    expect(await page.evaluate(() => (window as any).changes)).toEqual([1, 0]);
    await expect(page.locator('#fu [data-part="file-item"]')).toHaveCount(0);
  });

  test('a prevented Change keeps the previous list', async ({ page }) => {
    await setContent(page, FORM('name="docs"'));
    await add(page, ['a.txt']);
    await page.evaluate(() =>
      document
        .querySelector('#fu')!
        .addEventListener('emptyTortillaFileUploadChange', (e) => e.preventDefault()),
    );
    await add(page, ['b.txt']);
    await page.locator('#fu [data-part="file-item"] button').first().click();
    await expect.poll(() => submitted(page, '#f', 'docs')).toEqual(['a.txt']);
  });

  test('a <label for="host-id"> names the dropzone and a click on it focuses it', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="fu2">Your CV</label>
       <empty-tortilla-file-upload id="fu2" name="cv"></empty-tortilla-file-upload>`,
    );
    const zone = page.locator('#fu2 [data-part="dropzone"]');
    await expect(zone).toHaveAccessibleName('Your CV');
    await page.locator('label[for="fu2"]').click();
    await expect(zone).toBeFocused();
  });
});
