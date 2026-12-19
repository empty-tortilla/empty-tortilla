import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

test.describe('empty-tortilla-text-field — form integration', () => {
  test('value appears in FormData after typing', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="email" label="Email"></empty-tortilla-text-field>',
      ),
    );
    await page.locator('input').fill('alice@example.com');
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('email');
    });
    expect(formValue).toBe('alice@example.com');
  });

  test('form.reset() restores initial value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="email" label="Email" value="seed@example.com"></empty-tortilla-text-field>',
      ),
    );
    await page.locator('input').fill('changed@example.com');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('input')).toHaveValue('seed@example.com');
  });

  test('invalid state makes form.reportValidity() return false', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="email" label="Email" invalid error-text="bad"></empty-tortilla-text-field>',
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
        '<empty-tortilla-text-field name="email" label="Email" value="ok"></empty-tortilla-text-field>',
      ),
    );
    const reportResult = await page.evaluate(() =>
      document.querySelector<HTMLFormElement>('#f')!.reportValidity(),
    );
    expect(reportResult).toBe(true);
  });
});

const formData = (page: import('@playwright/test').Page, id: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [id, name],
  );

test.describe('empty-tortilla-text-field — the host submits', () => {
  test('the inner input has no name and no form owner; a name set as a property submits', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-text-field id="t" label="Email"></empty-tortilla-text-field>'),
    );
    await page.locator('#t').evaluate((el: any) => (el.name = 'email'));
    await page.locator('input').fill('a@b.c');
    await expect.poll(() => formData(page, 'f', 'email')).toEqual(['a@b.c']);
    const inner = await page.locator('#t input').evaluate((i: HTMLInputElement) => ({
      name: i.getAttribute('name'),
      form: i.form,
    }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('an empty field submits ""; a disabled one nothing; a read-only one its text', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-text-field name="e" label="Empty"></empty-tortilla-text-field>
        <empty-tortilla-text-field name="d" label="Off" value="x" disabled></empty-tortilla-text-field>
        <empty-tortilla-text-field name="r" label="Locked" value="kept" readonly required></empty-tortilla-text-field>`),
    );
    expect(await formData(page, 'f', 'e')).toEqual(['']);
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['kept']);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-text-field form="other" name="q" label="Q" value="v"></empty-tortilla-text-field></form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['v']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="t" label="T" default-value="start"></empty-tortilla-text-field>',
      ),
    );
    await expect(page.locator('input')).toHaveValue('start');
    await page.locator('input').fill('typed');
    await page.locator('input').blur();
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-text-field')!;
      const seen: string[] = [];
      el.addEventListener('emptyTortillaTextFieldChange', (e) =>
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

  test('the host has the native validity API, with the control’s own messages', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-text-field id="req" name="req" label="Name" required required-message="Votre nom"></empty-tortilla-text-field>
        <empty-tortilla-text-field id="mail" name="mail" label="Mail" type="email" value="ab"></empty-tortilla-text-field>`),
    );
    const read = () =>
      page.evaluate(() =>
        ['req', 'mail'].map((id) => {
          const el = document.getElementById(id) as any;
          return {
            valid: el.checkValidity(),
            message: el.validationMessage,
            missing: el.validity.valueMissing,
            type: el.validity.typeMismatch,
          };
        }),
      );
    const [req, mail] = await read();
    expect(req).toEqual({ valid: false, message: 'Votre nom', missing: true, type: false });
    expect(mail.valid).toBe(false);
    expect(mail.type).toBe(true);
    expect(mail.message).not.toBe('');
    // setCustomValidity layers a message over the control's own, and '' clears it.
    const custom = await page.evaluate(() => {
      const el = document.getElementById('req') as any;
      el.setCustomValidity('Taken');
      const during = [el.validationMessage, el.validity.customError];
      el.setCustomValidity('');
      return [...during, el.validity.customError];
    });
    expect(custom).toEqual(['Taken', true, false]);
    // A blocked native submit focuses the inner input.
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#req input')).toBeFocused();
  });

  test('a <label for> pointing at the host names the input and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-text-field id="ext"></empty-tortilla-text-field>`,
    );
    await expect(page.getByRole('textbox', { name: 'Outside label' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext input')).toBeFocused();
  });

  test('a restored state puts the text back, with no event', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-text-field name="t" label="T"></empty-tortilla-text-field>'),
    );
    const fired = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-text-field') as any;
      let n = 0;
      el.addEventListener('emptyTortillaTextFieldChange', () => n++);
      el.formStateRestoreCallback(JSON.stringify(['restored']), 'restore');
      return n;
    });
    expect(fired).toBe(0);
    await expect(page.locator('input')).toHaveValue('restored');
  });
});

test.describe('empty-tortilla-text-field — values and events', () => {
  test('writing the old value back in an Input listener re-syncs the input', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="d" label="Digits" value="12"></empty-tortilla-text-field>',
      ),
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-text-field') as any;
      el.addEventListener('emptyTortillaTextFieldInput', (e: CustomEvent<string>) => {
        el.value = e.detail.replace(/\D/g, '');
      });
    });
    await page.locator('input').press('End');
    await page.keyboard.type('3x');
    await expect(page.locator('input')).toHaveValue('123');
    await expect.poll(() => formData(page, 'f', 'd')).toEqual(['123']);
  });

  test('the same value written from outside still restores the input', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-text-field label="T" value="kept"></empty-tortilla-text-field>',
    );
    // A rejecting binding: the component wrote the typed text, the binding puts its own back.
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-text-field') as any;
      el.addEventListener('emptyTortillaTextFieldInput', () => {
        queueMicrotask(() => (el.value = 'kept'));
      });
    });
    await page.locator('input').press('End');
    await page.keyboard.type('!');
    await expect(page.locator('input')).toHaveValue('kept');
    // Now the prop and the DOM disagree only if a same-value write is skipped.
    await page.locator('input').evaluate((i: HTMLInputElement) => (i.value = 'stale'));
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-text-field') as any).value = 'kept'),
    );
    await expect(page.locator('input')).toHaveValue('kept');
  });

  test('a prevented Change restores the text committed before', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="t" label="T" value="first"></empty-tortilla-text-field>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-text-field')!
        .addEventListener('emptyTortillaTextFieldChange', (e) => e.preventDefault()),
    );
    await page.locator('input').fill('second');
    await page.locator('input').blur();
    await expect(page.locator('input')).toHaveValue('first');
    expect(await formData(page, 'f', 't')).toEqual(['first']);
  });

  test('no event at load, and none for a programmatic write', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaTextFieldInput', 'emptyTortillaTextFieldChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      '<empty-tortilla-text-field label="T" default-value="a"></empty-tortilla-text-field>',
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-text-field') as any).value = 'b'),
    );
    await expect(page.locator('input')).toHaveValue('b');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('Enter fires Submit, then submits the form once; preventing Submit stops it', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-text-field name="q" label="Search"></empty-tortilla-text-field>'),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__log = [];
      const el = document.querySelector('empty-tortilla-text-field')!;
      el.addEventListener('emptyTortillaTextFieldChange', (e) =>
        w.__log.push(`change:${(e as CustomEvent).detail}`),
      );
      el.addEventListener('emptyTortillaTextFieldSubmit', (e) => {
        w.__log.push(`submit:${(e as CustomEvent).detail}`);
        if (w.__block) e.preventDefault();
      });
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        w.__log.push(`form:${(e as SubmitEvent).submitter?.textContent}`);
      });
    });
    await page.locator('input').fill('tacos');
    await page.locator('input').press('Enter');
    await expect
      .poll(() => page.evaluate(() => (window as any).__log))
      .toEqual(['change:tacos', 'submit:tacos', 'form:submit']);
    await page.evaluate(() => ((window as any).__block = true));
    await page.locator('input').press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__log.length)).toBe(4);
    await page.waitForTimeout(50); // nothing more arrives
    expect(await page.evaluate(() => (window as any).__log.at(-1))).toBe('submit:tacos');
  });

  test('Enter in a multi-line field adds a line and submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-text-field name="m" label="Notes" multiline></empty-tortilla-text-field>',
      ),
    );
    await page.evaluate(() => {
      (window as any).__n = 0;
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        (window as any).__n++;
      });
    });
    await page.locator('textarea').fill('a');
    await page.locator('textarea').press('Enter');
    await page.waitForTimeout(50); // a submit would have arrived by now
    expect(await page.evaluate(() => (window as any).__n)).toBe(0);
  });
});
