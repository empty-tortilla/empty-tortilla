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

test.describe('empty-tortilla-input-otp — the host submits', () => {
  test('a name set as a property submits the code; the boxes have no name or form owner', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-input-otp id="o" label="Code"></empty-tortilla-input-otp>'),
    );
    await page.locator('#o').evaluate((el: any) => (el.name = 'code'));
    await page.locator('input').first().focus();
    await page.keyboard.type('1234');
    await expect.poll(() => formData(page, 'f', 'code')).toEqual(['1234']);
    const inner = await page
      .locator('#o input')
      .first()
      .evaluate((i: HTMLInputElement) => ({ name: i.getAttribute('name'), form: i.form }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('form="id" submits to that form; disabled submits nothing', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f">
         <empty-tortilla-input-otp form="other" name="q" aria-label="Q" value="12"></empty-tortilla-input-otp>
         <empty-tortilla-input-otp name="d" aria-label="D" value="12" disabled></empty-tortilla-input-otp>
       </form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['12']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
    expect(await formData(page, 'f', 'd')).toEqual([]);
  });

  test('required: an incomplete code is valueMissing with requiredMessage, on the first box', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-input-otp id="o" name="c" label="Code" required required-message="Le code complet"></empty-tortilla-input-otp>',
      ),
    );
    const read = () =>
      page
        .locator('#o')
        .evaluate((el: any) => [
          el.checkValidity(),
          el.validity.valueMissing,
          el.validationMessage,
        ]);
    expect(await read()).toEqual([false, true, 'Le code complet']);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#o input').first()).toBeFocused();
    await page.keyboard.type('1234');
    await expect.poll(read).toEqual([true, false, '']);
  });

  test('reset returns to defaultValue and fires Change once; a prevented Change restores', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-input-otp name="c" aria-label="Code" default-value="12"></empty-tortilla-input-otp>',
      ),
    );
    await page.locator('input').nth(2).focus();
    await page.keyboard.type('34');
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-input-otp')!;
      const seen: unknown[] = [];
      el.addEventListener('emptyTortillaInputOtpChange', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['12']);
    expect(await formData(page, 'f', 'c')).toEqual(['12']);
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-input-otp')!
        .addEventListener('emptyTortillaInputOtpChange', (e) => e.preventDefault()),
    );
    await page.locator('input').nth(2).focus();
    await page.keyboard.type('9');
    await expect(page.locator('input').nth(2)).toHaveValue('');
    expect(await formData(page, 'f', 'c')).toEqual(['12']);
  });

  test('no event at load or for a programmatic write', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      document.addEventListener(
        'emptyTortillaInputOtpChange',
        () => (window as any).__events.push('change'),
        true,
      );
    });
    await setContent(
      page,
      '<empty-tortilla-input-otp aria-label="Code" default-value="12"></empty-tortilla-input-otp>',
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-input-otp') as any).value = '5'),
    );
    await expect(page.locator('input').first()).toHaveValue('5');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('a <label for> pointing at the host names the group and focuses the first box', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Outside</label><empty-tortilla-input-otp id="ext"></empty-tortilla-input-otp>`,
    );
    await expect(page.getByRole('group', { name: 'Outside' })).toBeVisible();
    await page.getByText('Outside').click();
    await expect(page.locator('#ext input').first()).toBeFocused();
  });
});
