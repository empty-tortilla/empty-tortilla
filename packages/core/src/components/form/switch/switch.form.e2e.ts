import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

test.describe('empty-tortilla-switch — form integration', () => {
  test('checked switch appears in FormData', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch name="notify" value="on" checked label="Notifications"></empty-tortilla-switch>',
      ),
    );
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('notify');
    });
    expect(formValue).toBe('on');
  });

  test('form.reset() returns to defaultChecked', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch name="notify" value="on" default-checked="true" label="Notify"></empty-tortilla-switch>',
      ),
    );
    await page.locator('[data-part="track"]').click();
    await expect(page.locator('[data-part="track"]')).toHaveAttribute('data-state', 'unchecked');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('[data-part="track"]')).toHaveAttribute('data-state', 'checked');
  });

  const all = (page: import('@playwright/test').Page, name: string) =>
    page.evaluate(
      (n) => new FormData(document.querySelector<HTMLFormElement>('#f')!).getAll(n),
      name,
    );

  test('a checked switch with a name attribute submits exactly one entry', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch name="notify" checked label="Notify"></empty-tortilla-switch>',
      ),
    );
    expect(await all(page, 'notify')).toEqual(['on']);
  });

  test('an unchecked switch submits nothing, as an unchecked checkbox', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-switch name="notify" label="Notify"></empty-tortilla-switch>'),
    );
    expect(await all(page, 'notify')).toEqual([]);
    // No hidden input any more: the host submits.
    expect(await page.locator('empty-tortilla-switch input').count()).toBe(0);
  });

  test('a name set as a property submits one entry', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-switch id="s" checked label="Notify"></empty-tortilla-switch>'),
    );
    await page.locator('#s').evaluate((s: any) => (s.name = 'viaProp'));
    await expect.poll(() => all(page, 'viaProp')).toEqual(['on']);
  });

  test('a disabled switch submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch name="notify" checked disabled label="Notify"></empty-tortilla-switch>',
      ),
    );
    expect(await all(page, 'notify')).toEqual([]);
  });

  test('inside empty-tortilla-form, getValues() reads a single string', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-form id="ef"><empty-tortilla-switch name="notify" checked label="Notify"></empty-tortilla-switch></empty-tortilla-form>`,
    );
    const v = await page.locator('#ef').evaluate(async (f: any) => (await f.getValues()).notify);
    expect(v).toBe('on');
  });

  test('form.reset() returns an authored-checked switch to on', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch name="notify" checked label="Notify"></empty-tortilla-switch>',
      ),
    );
    await page.locator('[data-part="track"]').click();
    await expect(page.locator('[data-part="track"]')).toHaveAttribute('data-state', 'unchecked');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('[data-part="track"]')).toHaveAttribute('data-state', 'checked');
    expect(await all(page, 'notify')).toEqual(['on']);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-switch form="other" name="sw" checked label="S"></empty-tortilla-switch></form>`,
    );
    const read = (id: string) =>
      page.evaluate(
        (f) => new FormData(document.getElementById(f) as HTMLFormElement).getAll('sw'),
        id,
      );
    expect(await read('other')).toEqual(['on']);
    expect(await read('f')).toEqual([]);
  });

  test('required: an off switch is invalid with its own message, anchored on the track', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch id="s" name="terms" required required-message="Acceptez les conditions" label="Terms"></empty-tortilla-switch>',
      ),
    );
    const before = await page.locator('#s').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(before).toEqual({ valid: false, missing: true, message: 'Acceptez les conditions' });
    await expect(page.getByRole('switch', { name: 'Terms' })).toHaveAttribute(
      'aria-required',
      'true',
    );
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole('switch', { name: 'Terms' })).toBeFocused();
    await page.getByRole('switch', { name: 'Terms' }).click();
    expect(await page.locator('#s').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('a read-only required switch is submitted but never invalid', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-switch id="s" name="x" required readonly label="X"></empty-tortilla-switch>',
      ),
    );
    expect(await page.locator('#s').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('a prevented Change flips the switch back; a programmatic write fires nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-switch name="sw" label="S"></empty-tortilla-switch>'),
    );
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-switch') as any;
      const seen: boolean[] = [];
      el.addEventListener('emptyTortillaSwitchChange', (e: CustomEvent<boolean>) => {
        seen.push(e.detail);
        e.preventDefault();
      });
      el.checked = true;
      el.checked = false;
      return seen;
    });
    expect(changes).toEqual([]);
    await page.getByRole('switch', { name: 'S' }).click();
    await expect(page.getByRole('switch', { name: 'S' })).toHaveAttribute('aria-checked', 'false');
    expect(await all(page, 'sw')).toEqual([]);
  });

  test('a <label for> pointing at the host names the switch, and clicking it flips it', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<label for="ext">Dark mode</label><empty-tortilla-switch id="ext" name="dark"></empty-tortilla-switch>',
      ),
    );
    await expect(page.getByRole('switch', { name: 'Dark mode' })).toBeVisible();
    await page.getByText('Dark mode').click();
    await expect(page.getByRole('switch', { name: 'Dark mode' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(await all(page, 'dark')).toEqual(['on']);
  });
});
