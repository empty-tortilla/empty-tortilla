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

test.describe('empty-tortilla-mention — the host submits', () => {
  test('a name set as a property submits; the field has no name and no form owner', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-mention id="m" label="Comment"></empty-tortilla-mention>'),
    );
    await page.locator('#m').evaluate((el: any) => (el.name = 'comment'));
    await page.locator('#m textarea').fill('hello');
    await expect.poll(() => formData(page, 'f', 'comment')).toEqual(['hello']);
    const inner = await page.locator('#m textarea').evaluate((t: HTMLTextAreaElement) => ({
      name: t.getAttribute('name'),
      form: t.form,
    }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('empty submits ""; disabled nothing; read-only its text and never invalid', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-mention name="e" label="Empty"></empty-tortilla-mention>
        <empty-tortilla-mention name="d" label="Off" value="x" disabled></empty-tortilla-mention>
        <empty-tortilla-mention id="r" name="r" label="Locked" value="kept" readonly required></empty-tortilla-mention>`),
    );
    expect(await formData(page, 'f', 'e')).toEqual(['']);
    expect(await formData(page, 'f', 'd')).toEqual([]);
    expect(await formData(page, 'f', 'r')).toEqual(['kept']);
    expect(await page.locator('#r').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-mention form="other" name="q" label="Q" value="v"></empty-tortilla-mention></form>`,
    );
    expect(await formData(page, 'other', 'q')).toEqual(['v']);
    expect(await formData(page, 'f', 'q')).toEqual([]);
  });

  test('required uses its own message and a blocked submit focuses the field', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-mention id="m" name="m" label="Comment" required required-message="Écrivez un mot"></empty-tortilla-mention>',
      ),
    );
    const state = await page.locator('#m').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(state).toEqual({ valid: false, missing: true, message: 'Écrivez un mot' });
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#m textarea')).toBeFocused();
  });

  test('reset returns to defaultValue and fires Change once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-mention name="t" label="T" default-value="start"></empty-tortilla-mention>',
      ),
    );
    await expect(page.locator('textarea')).toHaveValue('start');
    await page.locator('textarea').fill('typed');
    await page.locator('textarea').blur();
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-mention')!;
      const seen: string[] = [];
      el.addEventListener('emptyTortillaMentionChange', (e) =>
        seen.push((e as CustomEvent<string>).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['start']);
    await expect(page.locator('textarea')).toHaveValue('start');
    expect(await formData(page, 'f', 't')).toEqual(['start']);
  });

  test('a <label for> pointing at the host names the field and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-mention id="ext"></empty-tortilla-mention>`,
    );
    await expect(page.getByRole('textbox', { name: 'Outside label' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext textarea')).toBeFocused();
  });
});

test.describe('empty-tortilla-mention — values and events', () => {
  test('writing the old value back in an Input listener re-syncs the field', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-mention name="d" label="Digits" value="12"></empty-tortilla-mention>',
      ),
    );
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-mention') as any;
      el.addEventListener('emptyTortillaMentionInput', (e: CustomEvent<string>) => {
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
        '<empty-tortilla-mention name="t" label="T" value="first"></empty-tortilla-mention>',
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-mention')!
        .addEventListener('emptyTortillaMentionChange', (e) => e.preventDefault()),
    );
    await page.locator('textarea').fill('second');
    await page.locator('textarea').blur();
    await expect(page.locator('textarea')).toHaveValue('first');
    expect(await formData(page, 'f', 't')).toEqual(['first']);
  });

  test('no event at load, and none for a programmatic write', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      for (const name of ['emptyTortillaMentionInput', 'emptyTortillaMentionChange'])
        document.addEventListener(name, () => (window as any).__events.push(name), true);
    });
    await setContent(
      page,
      '<empty-tortilla-mention label="T" default-value="a"></empty-tortilla-mention>',
    );
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-mention') as any).value = 'b'),
    );
    await expect(page.locator('textarea')).toHaveValue('b');
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('single-line: Enter fires Submit, then submits the form; preventing Submit stops it', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-mention name="q" label="Note" multiline="false"></empty-tortilla-mention>',
      ),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__log = [];
      const el = document.querySelector('empty-tortilla-mention')!;
      el.addEventListener('emptyTortillaMentionSubmit', (e) => {
        w.__log.push(`submit:${(e as CustomEvent).detail}`);
        if (w.__block) e.preventDefault();
      });
      document.querySelector('#f')!.addEventListener('submit', (e) => {
        e.preventDefault();
        w.__log.push('form');
      });
    });
    await page.locator('input').fill('hi');
    await page.locator('input').press('Enter');
    await expect
      .poll(() => page.evaluate(() => (window as any).__log))
      .toEqual(['submit:hi', 'form']);
    await page.evaluate(() => ((window as any).__block = true));
    await page.locator('input').press('Enter');
    await expect.poll(() => page.evaluate(() => (window as any).__log.length)).toBe(3);
    await page.waitForTimeout(50); // negative check: nothing more arrives
    expect(await page.evaluate(() => (window as any).__log.at(-1))).toBe('submit:hi');
  });
});
