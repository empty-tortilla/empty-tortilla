import { test, expect } from '../../../e2e-fixtures';
import { exposeInternals, setContent, submitNatively } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <input name="tf" value="x">
    <button type="submit">submit</button>
  </form>
`;

const entries = (page: import('@playwright/test').Page, form = '#f') =>
  page.evaluate((f) => [...new FormData(document.querySelector<HTMLFormElement>(f)!)], form);

test.describe('empty-tortilla-date-picker — form integration', () => {
  test('the host submits: a date, a range as two entries, a datetime; empty is ""', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-date-picker name="d" label="Date" value="2026-01-02"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker name="r" label="Stay" range value="2026-03-10/2026-03-14"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker name="dt" label="When" show-time value="2026-01-02T10:30"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker label="Unnamed" value="2026-05-05"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker name="empty" label="Empty"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker name="span" label="Empty span" range></empty-tortilla-date-picker>
      `),
    );
    expect(await entries(page)).toEqual([
      ['d', '2026-01-02'],
      ['r', '2026-03-10'],
      ['r', '2026-03-14'],
      ['dt', '2026-01-02T10:30'],
      // An empty date submits "", as a native date input; an empty range nothing.
      ['empty', ''],
      ['tf', 'x'],
    ]);
    // The inner input carries no name and has no form owner.
    const inner = await page
      .locator('empty-tortilla-date-picker')
      .first()
      .locator('[data-part="trigger"]')
      .evaluate((i: HTMLInputElement) => ({ name: i.getAttribute('name'), form: i.form }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('a name set as a property submits; disabled submits nothing; read-only its value', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-date-picker id="p" label="Date" value="2026-01-02"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker name="off" label="Off" disabled value="2026-01-03"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker name="ro" label="Locked" readonly required value="2026-01-04"></empty-tortilla-date-picker>
      `),
    );
    await page.locator('#p').evaluate((el: any) => (el.name = 'viaProp'));
    await expect
      .poll(() => entries(page))
      .toEqual([
        ['viaProp', '2026-01-02'],
        ['ro', '2026-01-04'],
        ['tf', 'x'],
      ]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-date-picker form="other" name="d" label="D" value="2026-01-02"></empty-tortilla-date-picker></form>`,
    );
    expect(await entries(page, '#other')).toEqual([['d', '2026-01-02']]);
    expect(await entries(page, '#f')).toEqual([]);
  });

  test('a pick updates the entry; reset returns to the loaded value with one Change', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-picker name="d" label="Date" value="2026-01-02"></empty-tortilla-date-picker>`,
      ),
    );
    const input = page.locator('[data-part="trigger"]');
    await input.click();
    await page.locator('[data-date="2026-01-20"] [data-part="day-button"]').click();
    await expect(input).toHaveValue('Jan 20, 2026');
    expect(await entries(page)).toEqual([
      ['d', '2026-01-20'],
      ['tf', 'x'],
    ]);
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-date-picker')!;
      const seen: unknown[] = [];
      el.addEventListener('emptyTortillaDatePickerChange', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      // A second reset changes nothing, and fires nothing.
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['2026-01-02']);
    await expect(input).toHaveValue('Jan 2, 2026');
    expect(await entries(page)).toEqual([
      ['d', '2026-01-02'],
      ['tf', 'x'],
    ]);
  });

  test('reset returns to defaultValue when one is set', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-picker name="d" label="Date" default-value="2026-06-01"></empty-tortilla-date-picker>`,
      ),
    );
    expect(await entries(page)).toEqual([
      ['d', '2026-06-01'],
      ['tf', 'x'],
    ]);
    await page
      .locator('empty-tortilla-date-picker')
      .evaluate((el: any) => (el.value = '2026-07-07'));
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.locator('[data-part="trigger"]')).toHaveValue('Jun 1, 2026');
  });

  test('emptying the text submits ""', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-picker name="d" label="Date" value="2026-01-02"></empty-tortilla-date-picker>`,
      ),
    );
    await page.locator('[data-part="trigger"]').fill('');
    await page.locator('input[name="tf"]').focus();
    expect(await entries(page)).toEqual([
      ['d', ''],
      ['tf', 'x'],
    ]);
  });

  test('required blocks a submit with its own message; read-only is never invalid', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-date-picker id="req" name="req" label="Date" required required-message="Choisissez une date"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker id="ro" name="ro" label="Locked" required readonly></empty-tortilla-date-picker>`),
    );
    const read = () =>
      page.evaluate(() =>
        ['req', 'ro'].map((id) => {
          const el = document.getElementById(id) as any;
          return [el.checkValidity(), el.validationMessage, el.validity.valueMissing];
        }),
      );
    expect(await read()).toEqual([
      [false, 'Choisissez une date', true],
      [true, '', false],
    ]);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#req [data-part="trigger"]')).toBeFocused();
    // A picked date satisfies it.
    await page.locator('#req').evaluate((el: any) => (el.value = '2026-01-02'));
    await expect.poll(async () => (await read())[0][0]).toBe(true);
  });

  test('invalid blocks a native submit and focuses the input with the message', async ({
    page,
    browserName,
  }) => {
    await exposeInternals(page);
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-picker name="d" label="Date" invalid error-text="Pick a weekday"></empty-tortilla-date-picker>`,
      ),
    );
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity()),
    ).toBe(false);
    const result = await submitNatively(
      page,
      'empty-tortilla-date-picker',
      '[data-part="trigger"]',
    );
    expect(result.submitted).toBe(false);
    expect(result.focusOnAnchor).toBe(true);
    expect(result.validationMessage).toBe('Pick a weekday');
    // Firefox focuses the anchor too, but still logs the host as "not focusable".
    if (browserName === 'chromium') expect(result.notFocusable).toBe(false);
  });

  test('a <label for> pointing at the host names the input and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Outside label</label><empty-tortilla-date-picker id="ext"></empty-tortilla-date-picker>`,
    );
    await expect(page.getByRole('combobox', { name: 'Outside label' })).toBeVisible();
    await page.getByText('Outside label').click();
    await expect(page.locator('#ext [data-part="trigger"]')).toBeFocused();
  });

  test('a host aria-label names the input and leaves the host', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-picker aria-label="Check-in"></empty-tortilla-date-picker>`,
    );
    await expect(page.getByRole('combobox', { name: 'Check-in' })).toBeVisible();
    expect(
      await page
        .locator('empty-tortilla-date-picker')
        .evaluate((el) => el.hasAttribute('aria-label')),
    ).toBe(false);
  });

  test('a restored state puts the date back, with no event', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-date-picker name="d" label="D"></empty-tortilla-date-picker>'),
    );
    const fired = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-date-picker') as any;
      let n = 0;
      el.addEventListener('emptyTortillaDatePickerChange', () => n++);
      el.formStateRestoreCallback(JSON.stringify(['2026-04-05']), 'restore');
      return n;
    });
    expect(fired).toBe(0);
    await expect(page.locator('[data-part="trigger"]')).toHaveValue('Apr 5, 2026');
  });

  test('a prevented Change keeps the previous date', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-picker name="d" label="Date" value="2026-01-02"></empty-tortilla-date-picker>`,
      ),
    );
    await page
      .locator('empty-tortilla-date-picker')
      .evaluate((el) =>
        el.addEventListener('emptyTortillaDatePickerChange', (e) => e.preventDefault()),
      );
    const input = page.locator('[data-part="trigger"]');
    await input.click();
    await page.locator('[data-date="2026-01-20"] [data-part="day-button"]').click();
    await expect(input).toHaveValue('Jan 2, 2026');
    expect(await page.locator('empty-tortilla-date-picker').evaluate((el: any) => el.value)).toBe(
      '2026-01-02',
    );
    await input.fill('2026-02-02');
    await page.locator('input[name="tf"]').focus();
    await expect(input).toHaveValue('Jan 2, 2026');
    expect(await entries(page)).toEqual([
      ['d', '2026-01-02'],
      ['tf', 'x'],
    ]);
  });

  test('no event at load, and none for a programmatic write', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__seen = [];
      document.addEventListener('emptyTortillaDatePickerChange', (e) =>
        (window as any).__seen.push((e as CustomEvent).detail),
      );
    });
    await setContent(
      page,
      `<empty-tortilla-date-picker label="D" default-value="2026-01-02" default-open></empty-tortilla-date-picker>`,
    );
    await page
      .locator('empty-tortilla-date-picker')
      .evaluate((el: any) => (el.value = '2026-03-03'));
    await expect(page.locator('[data-part="trigger"]')).toHaveValue('Mar 3, 2026');
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
  });

  test('an ISO timestamp as value is the local date; a bad value is no value', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-date-picker id="ts" name="ts" label="TS"></empty-tortilla-date-picker>
        <empty-tortilla-date-picker id="bad" name="bad" label="Bad" value="2026-02-30"></empty-tortilla-date-picker>`),
    );
    const local = await page.evaluate(() => {
      const at = new Date(2026, 2, 4, 10, 0);
      (document.getElementById('ts') as any).value = at.toISOString();
      const d = (n: number) => String(n).padStart(2, '0');
      return `${at.getFullYear()}-${d(at.getMonth() + 1)}-${d(at.getDate())}`;
    });
    await expect.poll(() => page.locator('#ts').evaluate((el: any) => el.value)).toBe(local);
    await expect(page.locator('#ts [data-part="trigger"]')).toHaveValue('Mar 4, 2026');
    expect(await page.locator('#bad').evaluate((el: any) => el.value)).toBeNull();
    await expect(page.locator('#bad [data-part="trigger"]')).toHaveValue('');
  });
});
