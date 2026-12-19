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

const day = (iso: string) => `[data-date="${iso}"] [data-part="day-button"]`;

test.describe('empty-tortilla-calendar — form integration', () => {
  test('the host submits a date ("" when empty) and a range as two entries', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-calendar name="d" focused-date="2026-04-15" value="2026-04-10"></empty-tortilla-calendar>
        <empty-tortilla-calendar name="r" focused-date="2026-04-15" range value="2026-04-08/2026-04-12"></empty-tortilla-calendar>
        <empty-tortilla-calendar name="empty" focused-date="2026-04-15"></empty-tortilla-calendar>`),
    );
    expect(await entries(page)).toEqual([
      ['d', '2026-04-10'],
      ['r', '2026-04-08'],
      ['r', '2026-04-12'],
      ['empty', ''],
    ]);
  });

  test('a pick writes the value and fires a cancelable Change; reset returns to the loaded value', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-calendar id="c" name="d" focused-date="2026-04-15" value="2026-04-10"></empty-tortilla-calendar>`,
      ),
    );
    await page.evaluate(() => {
      (window as any).__seen = [];
      document.getElementById('c')!.addEventListener('emptyTortillaCalendarChange', (e) => {
        (window as any).__seen.push((e as CustomEvent).detail);
        if ((window as any).__block) e.preventDefault();
      });
    });
    await page.locator(day('2026-04-20')).click();
    expect(await entries(page)).toEqual([['d', '2026-04-20']]);
    await expect(page.locator(day('2026-04-20'))).toHaveAttribute('aria-label', /, selected$/);
    await expect(page.getByRole('status')).toHaveText(/^Selected: Apr 20, 2026$/);
    // Prevented: the previous day stays picked.
    await page.evaluate(() => ((window as any).__block = true));
    await page.locator(day('2026-04-22')).click();
    await expect(page.locator(day('2026-04-20'))).toHaveAttribute('data-state', 'selected');
    expect(await entries(page)).toEqual([['d', '2026-04-20']]);
    await page.evaluate(() => ((window as any).__block = false));
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await entries(page)).toEqual([['d', '2026-04-10']]);
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([
      '2026-04-20',
      '2026-04-22',
      '2026-04-10',
    ]);
  });

  test('required blocks a submit; form="id" and a name set as a property work', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f">
         <empty-tortilla-calendar id="c" form="other" focused-date="2026-04-15" required required-message="Pick a day"></empty-tortilla-calendar>
       </form>`,
    );
    await page.locator('#c').evaluate((el: any) => (el.name = 'day'));
    expect(
      await page.locator('#c').evaluate((el: any) => [el.checkValidity(), el.validationMessage]),
    ).toEqual([false, 'Pick a day']);
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#other')!.checkValidity()),
    ).toBe(false);
    await page.locator(day('2026-04-16')).click();
    await expect.poll(() => entries(page, '#other')).toEqual([['day', '2026-04-16']]);
    expect(await entries(page, '#f')).toEqual([]);
  });

  test('a host aria-label names a group around the grids; no event at load', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__seen = 0;
      document.addEventListener('emptyTortillaCalendarChange', () => (window as any).__seen++);
    });
    await setContent(
      page,
      `<empty-tortilla-calendar aria-label="Delivery day" default-value="2026-04-10" focused-date="2026-04-15"></empty-tortilla-calendar>`,
    );
    await expect(page.getByRole('group', { name: 'Delivery day' })).toBeVisible();
    await expect(page.locator(day('2026-04-10'))).toHaveAttribute('data-state', 'selected');
    expect(await page.evaluate(() => (window as any).__seen)).toBe(0);
  });

  test('the first day of a range is announced; the locale picks the first day of the week', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-calendar range focused-date="2026-04-15" locale="de-DE"></empty-tortilla-calendar>`,
    );
    // German weeks start on Monday; the header reads the whole weekday.
    await expect(page.getByRole('columnheader').first()).toHaveAccessibleName('Montag');
    await page.locator(day('2026-04-20')).click();
    await expect(page.getByRole('status')).toHaveText(
      /selected as the start, choose the end date$/,
    );
  });
});
