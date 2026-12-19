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

test.describe('empty-tortilla-time-picker — form integration', () => {
  test('the host submits the time, "" when empty; disabled nothing; read-only its time', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-time-picker name="t" label="Time" value="09:30"></empty-tortilla-time-picker>
        <empty-tortilla-time-picker name="empty" label="Empty"></empty-tortilla-time-picker>
        <empty-tortilla-time-picker name="off" label="Off" disabled value="10:00"></empty-tortilla-time-picker>
        <empty-tortilla-time-picker name="ro" label="Locked" readonly required value="11:00"></empty-tortilla-time-picker>
        <empty-tortilla-time-picker label="Unnamed" value="12:00"></empty-tortilla-time-picker>`),
    );
    expect(await entries(page)).toEqual([
      ['t', '09:30'],
      ['empty', ''],
      ['ro', '11:00'],
    ]);
    const inner = await page
      .locator('empty-tortilla-time-picker')
      .first()
      .locator('[data-part="trigger"]')
      .evaluate((i: HTMLInputElement) => ({ name: i.getAttribute('name'), form: i.form }));
    expect(inner).toEqual({ name: null, form: null });
  });

  test('a name set as a property submits; form="id" submits to that form', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-time-picker id="t" form="other" label="T" value="08:15"></empty-tortilla-time-picker></form>`,
    );
    await page.locator('#t').evaluate((el: any) => (el.name = 'start'));
    await expect.poll(() => entries(page, '#other')).toEqual([['start', '08:15']]);
    expect(await entries(page, '#f')).toEqual([]);
  });

  test('a typed time updates the entry; reset returns to the loaded time with one Change', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-time-picker name="t" label="Time" hour-cycle="24" value="09:30"></empty-tortilla-time-picker>`,
      ),
    );
    const input = page.locator('[data-part="trigger"]');
    await input.fill('14:45');
    await page.locator('[type="submit"]').focus();
    expect(await entries(page)).toEqual([['t', '14:45']]);
    const changes = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-time-picker')!;
      const seen: unknown[] = [];
      el.addEventListener('emptyTortillaTimePickerChange', (e) =>
        seen.push((e as CustomEvent).detail),
      );
      document.querySelector<HTMLFormElement>('#f')!.reset();
      document.querySelector<HTMLFormElement>('#f')!.reset();
      return seen;
    });
    expect(changes).toEqual(['09:30']);
    await expect(input).toHaveValue('09:30');
    expect(await entries(page)).toEqual([['t', '09:30']]);
  });

  test('emptying the text clears the time: Change with null, no invalid mark', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-time-picker name="t" label="Time" hour-cycle="24" value="10:30"></empty-tortilla-time-picker>`,
      ),
    );
    await page.evaluate(() => {
      (window as any).__seen = [];
      document
        .querySelector('empty-tortilla-time-picker')!
        .addEventListener('emptyTortillaTimePickerChange', (e) =>
          (window as any).__seen.push((e as CustomEvent).detail),
        );
    });
    const input = page.locator('[data-part="trigger"]');
    await input.fill('');
    await input.press('Enter');
    await page.locator('[type="submit"]').focus();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([null]);
    await expect(input).toHaveValue('');
    await expect(input).not.toHaveAttribute('aria-invalid', /.*/);
    expect(await page.locator('empty-tortilla-time-picker').evaluate((el: any) => el.value)).toBe(
      null,
    );
    expect(await entries(page)).toEqual([['t', '']]);
  });

  test('required and invalid block a submit with their own messages', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-time-picker id="req" name="req" label="Time" required required-message="Choisissez une heure"></empty-tortilla-time-picker>
        <empty-tortilla-time-picker id="inv" name="inv" label="Time" value="09:00" invalid error-text="Closed"></empty-tortilla-time-picker>`),
    );
    const read = () =>
      page.evaluate(() =>
        ['req', 'inv'].map((id) => {
          const el = document.getElementById(id) as any;
          return [el.checkValidity(), el.validationMessage, el.validity.valueMissing];
        }),
      );
    expect(await read()).toEqual([
      [false, 'Choisissez une heure', true],
      [false, 'Closed', false],
    ]);
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#req [data-part="trigger"]')).toBeFocused();
  });

  test('refused text shows its reason in the error part and fires InvalidInput', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-time-picker name="t" label="Time" hour-cycle="24" value="10:30"></empty-tortilla-time-picker>`,
      ),
    );
    await page.evaluate(() => {
      (window as any).__bad = [];
      document
        .querySelector('empty-tortilla-time-picker')!
        .addEventListener('emptyTortillaTimePickerInvalidInput', (e) =>
          (window as any).__bad.push((e as CustomEvent).detail),
        );
    });
    const input = page.locator('[data-part="trigger"]');
    await input.fill('lunchtime');
    await page.locator('[type="submit"]').focus();
    await expect(input).toHaveValue('10:30');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-part="error"]')).toHaveText(
      /Could not understand "lunchtime"/,
    );
    const errorId = await page.locator('[data-part="error"]').getAttribute('id');
    await expect(input).toHaveAttribute('aria-describedby', new RegExp(errorId!));
    expect(await page.evaluate(() => (window as any).__bad)).toEqual([{ text: 'lunchtime' }]);
    // The same mistake twice is announced twice (the region's text changes).
    const status = () => page.locator('[role="status"]').evaluate((el) => el.textContent);
    const first = await status();
    await input.fill('lunchtime');
    await page.locator('[type="submit"]').focus();
    await expect.poll(status).not.toBe(first);
    expect((await status())!.trim()).toBe(first!.trim());
  });

  test('a <label for> names the input and focuses it; a host aria-label moves inside', async ({
    page,
  }) => {
    await setContent(
      page,
      `<label for="ext">Pickup</label><empty-tortilla-time-picker id="ext"></empty-tortilla-time-picker>
       <empty-tortilla-time-picker id="named" aria-label="Return"></empty-tortilla-time-picker>`,
    );
    await expect(page.getByRole('combobox', { name: 'Pickup' })).toBeVisible();
    await page.getByText('Pickup').click();
    await expect(page.locator('#ext [data-part="trigger"]')).toBeFocused();
    await expect(page.getByRole('combobox', { name: 'Return' })).toBeVisible();
    expect(await page.locator('#named').evaluate((el) => el.hasAttribute('aria-label'))).toBe(
      false,
    );
  });

  test('a prevented Change keeps the previous time; no event at load or on restore', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__seen = [];
      document.addEventListener('emptyTortillaTimePickerChange', (e) => {
        (window as any).__seen.push((e as CustomEvent).detail);
        if ((window as any).__block) e.preventDefault();
      });
    });
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-time-picker name="t" label="Time" hour-cycle="24" default-value="09:30"></empty-tortilla-time-picker>`,
      ),
    );
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    await page.evaluate(() => ((window as any).__block = true));
    const input = page.locator('[data-part="trigger"]');
    await input.fill('15:00');
    await page.locator('[type="submit"]').focus();
    await expect(input).toHaveValue('09:30');
    expect(await entries(page)).toEqual([['t', '09:30']]);
    await page
      .locator('empty-tortilla-time-picker')
      .evaluate((el: any) => el.formStateRestoreCallback(JSON.stringify(['07:05']), 'restore'));
    await expect(input).toHaveValue('07:05');
    expect(await page.evaluate(() => (window as any).__seen)).toEqual(['15:00']);
  });

  test('a time that is not one is no value, as on a native time input', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-time-picker name="t" label="Time" value="25:00"></empty-tortilla-time-picker>`,
      ),
    );
    expect(await page.locator('empty-tortilla-time-picker').evaluate((el: any) => el.value)).toBe(
      null,
    );
    expect(await entries(page)).toEqual([['t', '']]);
  });
});
