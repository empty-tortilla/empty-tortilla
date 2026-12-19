import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const fd = (page: import('@playwright/test').Page, name: string, id = 'f') =>
  page.evaluate(
    ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
    [id, name],
  );

test.describe('empty-tortilla-rating — form integration', () => {
  test('a name set as a property submits, and the name stays a property', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-rating id="r" value="3" label="Stay"></empty-tortilla-rating>'),
    );
    await page.locator('#r').evaluate((el: any) => (el.name = 'stay'));
    await expect.poll(() => fd(page, 'stay')).toEqual(['3']);
  });

  test('no rating submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-rating name="r" label="R"></empty-tortilla-rating>'),
    );
    expect(await fd(page, 'r')).toEqual([]);
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-rating form="other" name="r" value="4" label="R"></empty-tortilla-rating></form>`,
    );
    expect(await fd(page, 'r', 'other')).toEqual(['4']);
    expect(await fd(page, 'r', 'f')).toEqual([]);
  });

  test('disabled submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating name="r" value="2" disabled label="R"></empty-tortilla-rating>',
      ),
    );
    expect(await fd(page, 'r')).toEqual([]);
  });

  test('required: no rating blocks the submit with its own message, on the stars', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating id="r" name="r" required required-message="Notez votre séjour" label="Stay"></empty-tortilla-rating>',
      ),
    );
    const before = await page.locator('#r').evaluate((el: any) => ({
      valid: el.checkValidity(),
      missing: el.validity.valueMissing,
      message: el.validationMessage,
    }));
    expect(before).toEqual({ valid: false, missing: true, message: 'Notez votre séjour' });
    const stars = page.getByRole('slider', { name: 'Stay' });
    await expect(stars).toHaveAccessibleDescription('Required');
    await page.locator('button[type="submit"]').click();
    await expect(stars).toBeFocused();
    await page.keyboard.press('ArrowRight');
    expect(await page.locator('#r').evaluate((el: any) => el.checkValidity())).toBe(true);
    expect(await fd(page, 'r')).toEqual(['1']);
  });

  test('read-only and required is submitted but never invalid', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating id="r" name="r" required readonly label="R"></empty-tortilla-rating>',
      ),
    );
    expect(await page.locator('#r').evaluate((el: any) => el.checkValidity())).toBe(true);
  });

  test('invalid blocks the submit with errorText', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating id="r" name="r" value="2" invalid error-text="Too low" label="R"></empty-tortilla-rating>',
      ),
    );
    const v = await page
      .locator('#r')
      .evaluate((el: any) => ({ valid: el.checkValidity(), message: el.validationMessage }));
    expect(v).toEqual({ valid: false, message: 'Too low' });
  });

  test('a prevented Change puts the value back', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating id="r" name="r" value="2" label="R"></empty-tortilla-rating>',
      ),
    );
    await page
      .locator('#r')
      .evaluate((el: any) =>
        el.addEventListener('emptyTortillaRatingChange', (e: Event) => e.preventDefault()),
      );
    const stars = page.getByRole('slider', { name: 'R' });
    await stars.focus();
    await page.keyboard.press('End');
    await expect(stars).toHaveAttribute('aria-valuenow', '2');
    expect(await page.locator('#r').evaluate((el: any) => el.value)).toBe(2);
    expect(await fd(page, 'r')).toEqual(['2']);
  });

  test('the same value written back re-syncs the stars', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating id="r" name="r" value="2" label="R"></empty-tortilla-rating>',
      ),
    );
    await page
      .locator('#r')
      .evaluate((el: any) =>
        el.addEventListener('emptyTortillaRatingChange', () =>
          queueMicrotask(() => (el.value = 2)),
        ),
      );
    const stars = page.getByRole('slider', { name: 'R' });
    await stars.focus();
    await page.keyboard.press('ArrowRight');
    await expect(stars).toHaveAttribute('aria-valuenow', '2');
    expect(await fd(page, 'r')).toEqual(['2']);
  });

  test('value="" and a value above max are clamped, never NaN', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-rating name="e" value="" label="E"></empty-tortilla-rating>
        <empty-tortilla-rating name="o" value="7" label="O"></empty-tortilla-rating>`),
    );
    await expect(page.getByRole('slider', { name: 'E' })).toHaveAttribute('aria-valuenow', '0');
    await expect(page.getByRole('slider', { name: 'O' })).toHaveAttribute('aria-valuenow', '5');
    expect(await fd(page, 'e')).toEqual([]);
    expect(await fd(page, 'o')).toEqual(['5']);
  });

  test('reset returns to the loaded value and reports it once', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-rating id="r" name="r" value="3" label="R"></empty-tortilla-rating>',
      ),
    );
    await page.evaluate(() => {
      (window as any).__changes = [];
      document
        .getElementById('r')!
        .addEventListener('emptyTortillaRatingChange', (e) =>
          (window as any).__changes.push((e as CustomEvent).detail),
        );
    });
    await page.locator('[data-part="item"]').nth(4).click();
    expect(await fd(page, 'r')).toEqual(['5']);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.getByRole('slider', { name: 'R' })).toHaveAttribute('aria-valuenow', '3');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await page.evaluate(() => (window as any).__changes)).toEqual([5, 3]);
  });

  test('no event fires at load', async ({ page }) => {
    await setContent(page, '<div id="host"></div>');
    const count = await page.evaluate(async () => {
      let n = 0;
      document.addEventListener('emptyTortillaRatingChange', () => n++);
      document.getElementById('host')!.innerHTML =
        '<empty-tortilla-rating default-value="3" label="R"></empty-tortilla-rating>';
      await customElements.whenDefined('empty-tortilla-rating');
      // negative check: no event in the first 100 ms after load
      await new Promise((r) => setTimeout(r, 100));
      return n;
    });
    expect(count).toBe(0);
  });

  test('a host aria-label names the stars; a <label for> names and focuses them', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-rating id="a" aria-label="Service"></empty-tortilla-rating>
       <label for="ext">Food</label><empty-tortilla-rating id="ext"></empty-tortilla-rating>`,
    );
    await expect(page.getByRole('slider', { name: 'Service' })).toBeVisible();
    expect(await page.locator('#a').getAttribute('aria-label')).toBeNull();
    await page.getByText('Food').click();
    await expect(page.getByRole('slider', { name: 'Food' })).toBeFocused();
  });
});
