import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

test.describe('empty-tortilla-textarea — form integration', () => {
  test('value appears in FormData after typing', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-textarea name="bio" label="Bio"></empty-tortilla-textarea>'),
    );
    await page.locator('textarea').fill('A short bio.');
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('bio');
    });
    expect(formValue).toBe('A short bio.');
  });

  test('form.reset() restores initial value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="bio" label="Bio" value="seed bio"></empty-tortilla-textarea>',
      ),
    );
    await page.locator('textarea').fill('changed bio');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('textarea')).toHaveValue('seed bio');
  });

  test('form.reset() emits emptyTortillaTextareaChange once, with the restored value', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="bio" label="Bio" value="init"></empty-tortilla-textarea>',
      ),
    );
    await page.locator('textarea').fill('changed');
    const events = await page.evaluate(async () => {
      const host = document.querySelector('empty-tortilla-textarea')!;
      const seen: string[] = [];
      host.addEventListener('emptyTortillaTextareaChange', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      // negative check: the reset emits once, and nothing follows
      await new Promise((r) => setTimeout(r, 100));
      return seen;
    });
    expect(events).toEqual(['init']);
    await expect(page.locator('textarea')).toHaveValue('init');
    expect(await page.locator('empty-tortilla-textarea').evaluate((el: any) => el.value)).toBe(
      'init',
    );
  });

  test('invalid state makes form.reportValidity() return false', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="bio" label="Bio" invalid error-text="bad"></empty-tortilla-textarea>',
      ),
    );
    const reportResult = await page.evaluate(() =>
      document.querySelector<HTMLFormElement>('#f')!.reportValidity(),
    );
    expect(reportResult).toBe(false);
  });

  test('valid state makes form.reportValidity() return true', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="bio" label="Bio" value="ok"></empty-tortilla-textarea>',
      ),
    );
    const reportResult = await page.evaluate(() =>
      document.querySelector<HTMLFormElement>('#f')!.reportValidity(),
    );
    expect(reportResult).toBe(true);
  });

  test('disabled via fieldset propagates to the textarea', async ({ page }) => {
    await setContent(
      page,
      `<form id="f2"><fieldset id="fs"><empty-tortilla-textarea name="bio" label="Bio"></empty-tortilla-textarea></fieldset></form>`,
    );
    await page.evaluate(() => {
      document.querySelector<HTMLFieldSetElement>('#fs')!.disabled = true;
    });
    await expect(page.locator('textarea')).toBeDisabled();
  });
});

const formData = (page: import('@playwright/test').Page, id: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [id, name],
  );

test.describe('empty-tortilla-textarea — the host submits', () => {
  test('one entry, from the host; the composed field and textarea are in no form', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-textarea id="t" label="Bio"></empty-tortilla-textarea>'),
    );
    await page.locator('#t').evaluate((el: any) => (el.name = 'bio'));
    await page.locator('textarea').fill('Hello');
    await expect.poll(() => formData(page, 'f', 'bio')).toEqual(['Hello']);
    const inner = await page.evaluate(() => {
      const f = document.getElementById('f') as HTMLFormElement;
      const ta = document.querySelector('textarea')!;
      return {
        name: ta.getAttribute('name'),
        form: ta.form,
        elements: Array.from(f.elements).map((e) => e.tagName.toLowerCase()),
      };
    });
    expect(inner).toEqual({
      name: null,
      form: null,
      elements: ['empty-tortilla-textarea', 'button'],
    });
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-textarea form="other" name="q" label="Q" value="v" required></empty-tortilla-textarea></form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['v']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
  });

  test('an empty textarea submits ""; a disabled one nothing; a read-only one its text', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-textarea name="e" label="Empty"></empty-tortilla-textarea>
        <empty-tortilla-textarea name="d" label="Off" value="x" disabled></empty-tortilla-textarea>
        <empty-tortilla-textarea name="r" label="Locked" value="kept" readonly required></empty-tortilla-textarea>`),
    );
    expect(await formData(page, 'f', 'e')).toEqual(['']);
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['kept']);
  });

  test('the host validates with its own messages; a blocked submit focuses the textarea', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea id="req" name="req" label="Bio" required required-message="Écrivez quelque chose"></empty-tortilla-textarea>',
      ),
    );
    const read = () =>
      page.evaluate(() => {
        const el = document.getElementById('req') as any;
        return [el.checkValidity(), el.validationMessage, el.validity.valueMissing];
      });
    expect(await read()).toEqual([false, 'Écrivez quelque chose', true]);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#req textarea')).toBeFocused();
    await page.locator('textarea').fill('ok');
    await expect.poll(read).toEqual([true, '', false]);
  });

  test('a soft limit over its count is tooLong', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea id="c" name="c" label="Bio" show-count maxlength="3" value="abcd"></empty-tortilla-textarea>',
      ),
    );
    const state = await page
      .locator('#c')
      .evaluate((el: any) => [el.validity.tooLong, el.validationMessage]);
    expect(state).toEqual([true, '1 over the limit']);
  });

  test('a <label for> pointing at the host names the textarea and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-textarea id="ext"></empty-tortilla-textarea>`,
    );
    await expect(page.getByRole('textbox', { name: 'Outside label' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext textarea')).toBeFocused();
  });

  test('writing the old value back in an Input listener re-syncs the textarea', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="d" label="Digits" value="12"></empty-tortilla-textarea>',
      ),
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-textarea') as any;
      el.addEventListener('emptyTortillaTextareaInput', (e: CustomEvent<string>) => {
        el.value = e.detail.replace(/\D/g, '');
      });
    });
    await page.locator('textarea').press('End');
    await page.keyboard.type('3x');
    await expect(page.locator('textarea')).toHaveValue('123');
    await expect.poll(() => formData(page, 'f', 'd')).toEqual(['123']);
  });

  test('a prevented Change restores the text committed before', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="t" label="T" value="first"></empty-tortilla-textarea>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-textarea')!
        .addEventListener('emptyTortillaTextareaChange', (e) => e.preventDefault()),
    );
    await page.locator('textarea').fill('second');
    await page.locator('textarea').blur();
    await expect(page.locator('textarea')).toHaveValue('first');
    expect(await formData(page, 'f', 't')).toEqual(['first']);
  });

  test('no event at load, and none for a programmatic write or a restore', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaTextareaInput', 'emptyTortillaTextareaChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-textarea name="t" label="T" default-value="a"></empty-tortilla-textarea>',
      ),
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-textarea') as any;
      el.value = 'b';
      el.formStateRestoreCallback(JSON.stringify(['restored']), 'restore');
    });
    await expect(page.locator('textarea')).toHaveValue('restored');
    expect(await formData(page, 'f', 't')).toEqual(['restored']);
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });
});
