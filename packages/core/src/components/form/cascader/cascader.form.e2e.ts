import { test, expect } from '../../../e2e-fixtures';
import { setContent, exposeInternals, submitNatively } from '../../../e2e-utils';

const OPTIONS = `
  <empty-tortilla-cascader-option value="ny" label="New York">
    <empty-tortilla-cascader-option value="c" label="NYC"></empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option value="tx" label="Texas"></empty-tortilla-cascader-option>
`;

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

const entries = (page: import('@playwright/test').Page) =>
  page.evaluate(() => [...new FormData(document.querySelector<HTMLFormElement>('#f')!)]);

test.describe('empty-tortilla-cascader — form integration', () => {
  test('the initial path submits at load, and a value set from code replaces it', async ({
    page,
  }) => {
    await setContent(page, withinForm(`<div id="slot"></div>`));
    await page.evaluate((options) => {
      const el = document.createElement('empty-tortilla-cascader') as any;
      el.name = 'loc';
      el.label = 'Location';
      el.defaultValue = ['ny', 'c'];
      el.innerHTML = options;
      document.querySelector('#slot')!.appendChild(el);
    }, OPTIONS);
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('New York / NYC');
    expect(await entries(page)).toEqual([
      ['loc', 'ny'],
      ['loc', 'c'],
    ]);
    await page.locator('empty-tortilla-cascader').evaluate((el: any) => (el.value = ['tx']));
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Texas');
    expect(await entries(page)).toEqual([['loc', 'tx']]);
  });

  test('a cascader without a name submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(`<empty-tortilla-cascader label="Location">${OPTIONS}</empty-tortilla-cascader>`),
    );
    await page.locator('[data-part="trigger-button"]').click();
    await page.locator('[data-part="column"]').first().getByText('Texas').click();
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Texas');
    expect(await entries(page)).toEqual([]);
  });

  test('form.reset() restores the initial path', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-cascader name="loc" label="Location">${OPTIONS}</empty-tortilla-cascader>`,
      ),
    );
    await page.locator('empty-tortilla-cascader').evaluate((el: any) => (el.value = ['tx']));
    expect(await entries(page)).toEqual([['loc', 'tx']]);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await entries(page)).toEqual([]);
  });

  test('inside <fieldset disabled> it reports disabled, and comes back when re-enabled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form><fieldset disabled>
        <empty-tortilla-cascader name="loc" label="Location">${OPTIONS}</empty-tortilla-cascader>
      </fieldset></form>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="cascader"]');
    const trigger = page.locator('[data-part="trigger-button"]');
    await expect(root).toHaveAttribute('data-state', 'disabled');
    await expect(trigger).toHaveAttribute('data-state', 'disabled');
    await page.evaluate(() => document.querySelector('fieldset')!.removeAttribute('disabled'));
    await expect(root).toHaveAttribute('data-state', 'closed');
    await expect(trigger).toBeEnabled();
  });

  test('required: an empty cascader blocks the submit at the trigger; a pick releases it', async ({
    page,
  }) => {
    await exposeInternals(page);
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-cascader name="loc" label="Location" required required-message="Pick a place">${OPTIONS}</empty-tortilla-cascader>`,
      ),
    );
    const result = await submitNatively(
      page,
      'empty-tortilla-cascader',
      '[data-part="trigger-button"]',
    );
    expect(result.submitted).toBe(false);
    expect(result.focusOnAnchor).toBe(true);
    expect(result.validationMessage).toBe('Pick a place');
    await page.locator('[data-part="trigger-button"]').click();
    await page.locator('[data-part="column"]').first().getByText('Texas').click();
    expect(
      await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.checkValidity()),
    ).toBe(true);
  });

  test('required: validity follows a value set in code at once, not on the next render', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-cascader name="loc" label="Location" required>${OPTIONS}</empty-tortilla-cascader>`,
      ),
    );
    const seen = await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-cascader') as any;
      const form = document.querySelector<HTMLFormElement>('#f')!;
      el.value = ['tx'];
      const filled = form.checkValidity();
      el.value = undefined;
      return [filled, form.checkValidity()];
    });
    expect(seen).toEqual([true, false]);
  });
});

test.describe('empty-tortilla-cascader — host form participation (2026-11-21)', () => {
  const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
    page.evaluate(
      ([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
      [name, form] as const,
    );

  test('a name set as a property submits the path; form="id" sends it to that form', async ({
    page,
  }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-cascader id="c" form="other" label="Place" value="ny,c">${OPTIONS}</empty-tortilla-cascader></form>`,
    );
    await page.locator('#c').evaluate((el: any) => (el.name = 'place'));
    await expect.poll(() => all(page, 'place', 'other')).toEqual(['ny', 'c']);
    expect(await all(page, 'place', 'f')).toEqual([]);
  });

  test('a prevented Change keeps the old path and its submission', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        `<empty-tortilla-cascader name="place" label="Place" value="tx">${OPTIONS}</empty-tortilla-cascader>`,
      ),
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-cascader')!
        .addEventListener('emptyTortillaCascaderChange', (e) => e.preventDefault()),
    );
    await page.locator('[data-part="trigger-button"]').click();
    await page.getByRole('option', { name: /New York/ }).click();
    await page.getByRole('option', { name: 'NYC' }).click();
    await expect(page.locator('[data-part="trigger-label"]')).toHaveText('Texas');
    expect(await all(page, 'place')).toEqual(['tx']);
  });
});
