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

test.describe('empty-tortilla-input-mask — the host submits', () => {
  test('a name set as a property submits the formatted text; the inner input has no name', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-input-mask id="m" label="Phone" mask="(999) 999"></empty-tortilla-input-mask>',
      ),
    );
    await page.locator('#m').evaluate((el: any) => (el.name = 'phone'));
    await page.locator('input').focus();
    await page.keyboard.type('123456');
    await expect.poll(() => formData(page, 'f', 'phone')).toEqual(['(123) 456']);
    const inner = await page.locator('#m input').evaluate((i: HTMLInputElement) => ({
      name: i.getAttribute('name'),
      form: i.form,
    }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('unmask submits the raw characters, once; disabled submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-input-mask label="A" name="raw" mask="(999) 999" default-value="123456" unmask></empty-tortilla-input-mask>
        <empty-tortilla-input-mask label="B" name="off" mask="(999) 999" default-value="123456" unmask disabled></empty-tortilla-input-mask>`),
    );
    expect(await formData(page, 'f', 'raw')).toEqual(['123456']);
    expect(await formData(page, 'f', 'off')).toEqual([]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-input-mask form="other" name="q" label="Q" mask="999" value="123"></empty-tortilla-input-mask></form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['123']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
  });

  test('reset returns to defaultValue and fires Change once; a prevented Change restores', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-input-mask name="m" label="M" mask="999-999" default-value="111222"></empty-tortilla-input-mask>',
      ),
    );
    await page.locator('input').fill('999888');
    await page.locator('input').blur();
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-input-mask')!;
      const seen: unknown[] = [];
      el.addEventListener('emptyTortillaInputMaskChange', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['111-222']);
    await expect(page.locator('input')).toHaveValue('111-222');
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-input-mask')!
        .addEventListener('emptyTortillaInputMaskChange', (e) => e.preventDefault()),
    );
    await page.locator('input').fill('333444');
    await page.locator('input').blur();
    await expect(page.locator('input')).toHaveValue('111-222');
    expect(await formData(page, 'f', 'm')).toEqual(['111-222']);
  });

  test('no event at load; the same value written back re-syncs the input', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaInputMaskInput', 'emptyTortillaInputMaskChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      '<empty-tortilla-input-mask label="M" mask="999" default-value="12"></empty-tortilla-input-mask>',
    );
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-input-mask') as any;
      el.addEventListener('emptyTortillaInputMaskInput', () => (el.value = '12'));
    });
    await page.locator('input').press('End');
    await page.keyboard.type('3');
    await expect(page.locator('input')).toHaveValue('12');
  });

  test('Enter commits, fires Submit, then submits the form', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-input-mask name="q" label="Q" mask="999"></empty-tortilla-input-mask>',
      ),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__log = [];
      const el = document.querySelector('empty-tortilla-input-mask')!;
      el.addEventListener('emptyTortillaInputMaskChange', (e) =>
        w.__log.push(`change:${(e as CustomEvent).detail}`),
      );
      el.addEventListener('emptyTortillaInputMaskSubmit', (e) =>
        w.__log.push(`submit:${(e as CustomEvent).detail}`),
      );
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        w.__log.push('form');
      });
    });
    await page.locator('input').focus();
    await page.keyboard.type('12');
    await page.locator('input').press('Enter');
    await expect
      .poll(() => page.evaluate(() => (window as any).__log))
      .toEqual(['change:12', 'submit:12', 'form']);
  });

  test('required: valueMissing with requiredMessage; a <label for> names and focuses', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`<label for="m">Outside</label>
        <empty-tortilla-input-mask id="m" name="m" mask="999" required required-message="Requis"></empty-tortilla-input-mask>`),
    );
    const v = await page
      .locator('#m')
      .evaluate((el: any) => [el.checkValidity(), el.validity.valueMissing, el.validationMessage]);
    expect(v).toEqual([false, true, 'Requis']);
    await expect(page.getByRole('textbox', { name: 'Outside' })).toBeVisible();
    await page.getByText('Outside').click();
    await expect(page.locator('#m input')).toBeFocused();
  });
});
