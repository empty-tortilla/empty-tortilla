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

test.describe('empty-tortilla-password-input — the host submits', () => {
  test('a name set as a property submits; the input and the composed field are in no form', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input id="p" label="Password"></empty-tortilla-password-input>',
      ),
    );
    await page.locator('#p').evaluate((el: any) => (el.name = 'pw'));
    await page.locator('input').fill('s3cret');
    await expect.poll(() => formData(page, 'f', 'pw')).toEqual(['s3cret']);
    const inner = await page.evaluate(() => {
      const f = document.getElementById('f') as HTMLFormElement;
      const input = document.querySelector('input')!;
      return {
        name: input.getAttribute('name'),
        form: input.form,
        elements: Array.from(f.elements).map((e) => e.tagName.toLowerCase()),
      };
    });
    expect(inner.name).toBeNull();
    expect(inner.form).toBeNull();
    expect(inner.elements).not.toContain('empty-tortilla-text-field');
    expect(inner.elements).toContain('empty-tortilla-password-input');
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-password-input form="other" name="pw" label="P" value="v" required></empty-tortilla-password-input></form>`,
    );
    expect(await formData(page, 'other', 'pw')).toEqual(['v']);
    expect(await formData(page, 'f', 'pw')).toEqual([]);
  });

  test('disabled submits nothing; read-only submits its text and is never invalid', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-password-input name="d" label="Off" value="x" disabled></empty-tortilla-password-input>
        <empty-tortilla-password-input id="r" name="r" label="Locked" readonly required></empty-tortilla-password-input>`),
    );
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['']);
    expect(await page.locator('#r').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('required uses requiredMessage; a blocked submit focuses the input', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input id="req" name="req" label="Password" required required-message="Mot de passe requis"></empty-tortilla-password-input>',
      ),
    );
    const read = () =>
      page.evaluate(() => {
        const el = document.getElementById('req') as any;
        return [el.checkValidity(), el.validationMessage, el.validity.valueMissing];
      });
    expect(await read()).toEqual([false, 'Mot de passe requis', true]);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#req input')).toBeFocused();
    await page.locator('input').fill('ok');
    await expect.poll(read).toEqual([true, '', false]);
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input name="t" label="T" default-value="start"></empty-tortilla-password-input>',
      ),
    );
    await expect(page.locator('input')).toHaveValue('start');
    await page.locator('input').fill('typed');
    await page.locator('input').blur();
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-password-input')!;
      const seen: string[] = [];
      el.addEventListener('emptyTortillaPasswordInputChange', (e) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['start']);
    await expect(page.locator('input')).toHaveValue('start');
    expect(await formData(page, 'f', 't')).toEqual(['start']);
  });

  test('a <label for> pointing at the host names the input and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-password-input id="ext"></empty-tortilla-password-input>`,
    );
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext input')).toBeFocused();
    const name = await page.locator('#ext input').evaluate((i) =>
      (i.getAttribute('aria-labelledby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent)
        .join(' '),
    );
    expect(name).toBe('Outside label');
  });

  test('writing the old value back in an Input listener re-syncs the input', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input name="d" label="PIN" value="12" revealed></empty-tortilla-password-input>',
      ),
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-password-input') as any;
      el.addEventListener('emptyTortillaPasswordInputInput', (e: CustomEvent<string>) => {
        el.value = e.detail.replace(/\D/g, '');
      });
    });
    await page.locator('input').press('End');
    await page.keyboard.type('3x');
    await expect(page.locator('input')).toHaveValue('123');
    await expect.poll(() => formData(page, 'f', 'd')).toEqual(['123']);
  });

  test('a prevented Change restores the text committed before', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input name="t" label="T" value="first"></empty-tortilla-password-input>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-password-input')!
        .addEventListener('emptyTortillaPasswordInputChange', (e) => e.preventDefault()),
    );
    await page.locator('input').fill('second');
    await page.locator('input').blur();
    await expect(page.locator('input')).toHaveValue('first');
    expect(await formData(page, 'f', 't')).toEqual(['first']);
  });

  test('no event at load, and none for a programmatic write or a restore', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaPasswordInputInput', 'emptyTortillaPasswordInputChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input name="t" label="T" default-value="a"></empty-tortilla-password-input>',
      ),
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-password-input') as any;
      el.value = 'b';
      el.formStateRestoreCallback(JSON.stringify(['restored']), 'restore');
    });
    await expect(page.locator('input')).toHaveValue('restored');
    expect(await formData(page, 'f', 't')).toEqual(['restored']);
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('Enter fires Submit, then submits the form once; preventing Submit stops it', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-password-input name="q" label="Password"></empty-tortilla-password-input>',
      ),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__log = [];
      const el = document.querySelector('empty-tortilla-password-input')!;
      el.addEventListener('emptyTortillaPasswordInputSubmit', (e) => {
        w.__log.push(`submit:${(e as CustomEvent).detail}`);
        if (w.__block) e.preventDefault();
      });
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        w.__log.push('form');
      });
    });
    await page.locator('input').fill('pw');
    await page.locator('input').press('Enter');
    await expect
      .poll(() => page.evaluate(() => (window as any).__log))
      .toEqual(['submit:pw', 'form']);
    await page.evaluate(() => ((window as any).__block = true));
    await page.locator('input').press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__log.length)).toBe(3);
    await page.waitForTimeout(50); // nothing more arrives
    expect(await page.evaluate(() => (window as any).__log.at(-1))).toBe('submit:pw');
  });

  test('a shown password is hidden when the form it submits to (form="id") submits', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="other"><button type="submit">go</button></form>
       <empty-tortilla-password-input form="other" name="pw" label="P" value="v" revealed></empty-tortilla-password-input>`,
    );
    await page.evaluate(() =>
      document.getElementById('other')!.addEventListener('submit', (e) => e.preventDefault()),
    );
    await page.getByRole('button', { name: 'go' }).click();
    await expect(page.locator('input')).toHaveAttribute('type', 'password');
  });
});
