import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const entries = (page: import('@playwright/test').Page, form = '#f') =>
  page.evaluate((f) => [...new FormData(document.querySelector<HTMLFormElement>(f)!)], form);

test.describe('empty-tortilla-date-time-picker — form integration', () => {
  test('the host submits one entry under its name; reset restores the loaded value', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-time-picker name="when" label="When" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>
         <empty-tortilla-date-time-picker label="Unnamed" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>
         <empty-tortilla-date-time-picker name="empty" label="Empty"></empty-tortilla-date-time-picker>`,
      ),
    );
    expect(await entries(page)).toEqual([
      ['when', '2026-01-02T10:30'],
      ['empty', ''],
    ]);
    // The composed date-picker takes no part: no name, no form owner on its input.
    const inner = await page
      .locator('empty-tortilla-date-time-picker')
      .first()
      .evaluate((el) => {
        const dp = el.querySelector('empty-tortilla-date-picker') as any;
        const input = el.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
        return { name: dp.name ?? null, form: input.form };
      });
    expect(inner).toEqual({ name: null, form: null });
    const input = page.locator('[data-part="trigger"]').first();
    await input.fill('2026-02-03T11:45');
    await page.locator('[type="submit"]').focus();
    expect((await entries(page))[0]).toEqual(['when', '2026-02-03T11:45']);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect((await entries(page))[0]).toEqual(['when', '2026-01-02T10:30']);
    await expect(input).not.toHaveValue(/Feb/);
  });

  test('form="id", a name set as a property, and a <label for> work on the host', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f">
         <label for="dt">Departure</label>
         <empty-tortilla-date-time-picker id="dt" form="other" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>
       </form>`,
    );
    await page.locator('#dt').evaluate((el: any) => (el.name = 'when'));
    await expect.poll(() => entries(page, '#other')).toEqual([['when', '2026-01-02T10:30']]);
    expect(await entries(page, '#f')).toEqual([]);
    await expect(page.getByRole('combobox', { name: 'Departure' })).toBeVisible();
    await page.getByText('Departure').click();
    await expect(page.locator('#dt [data-part="trigger"]')).toBeFocused();
  });

  test('required and invalid make the host invalid; read-only never is', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-date-time-picker id="req" name="req" label="When" required required-message="Pick a slot"></empty-tortilla-date-time-picker>
        <empty-tortilla-date-time-picker id="inv" name="inv" label="When" value="2026-01-02T10:30" invalid error-text="Taken"></empty-tortilla-date-time-picker>
        <empty-tortilla-date-time-picker id="ro" name="ro" label="When" required readonly></empty-tortilla-date-time-picker>`),
    );
    const read = () =>
      page.evaluate(() =>
        ['req', 'inv', 'ro'].map((id) => {
          const el = document.getElementById(id) as any;
          return [el.checkValidity(), el.validationMessage];
        }),
      );
    expect(await read()).toEqual([
      [false, 'Pick a slot'],
      [false, 'Taken'],
      [true, ''],
    ]);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#req [data-part="trigger"]')).toBeFocused();
  });

  test('a prevented Change keeps the previous value in the host and the inner picker', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-time-picker name="when" label="When" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>`,
      ),
    );
    await page
      .locator('empty-tortilla-date-time-picker')
      .evaluate((el) =>
        el.addEventListener('emptyTortillaDateTimePickerChange', (e) => e.preventDefault()),
      );
    const input = page.locator('[data-part="trigger"]');
    await input.fill('2026-02-03T11:45');
    await page.locator('[type="submit"]').focus();
    await expect(input).not.toHaveValue(/Feb/);
    expect(await entries(page)).toEqual([['when', '2026-01-02T10:30']]);
  });

  test('no event at load; a restored state fires none either', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__seen = [];
      document.addEventListener('emptyTortillaDateTimePickerChange', (e) =>
        (window as any).__seen.push((e as CustomEvent).detail),
      );
    });
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-date-time-picker name="when" label="When" default-value="2026-01-02T10:30"></empty-tortilla-date-time-picker>`,
      ),
    );
    await page
      .locator('empty-tortilla-date-time-picker')
      .evaluate((el: any) =>
        el.formStateRestoreCallback(JSON.stringify(['2026-05-06T07:08']), 'restore'),
      );
    await expect.poll(() => entries(page)).toEqual([['when', '2026-05-06T07:08']]);
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
  });
});
