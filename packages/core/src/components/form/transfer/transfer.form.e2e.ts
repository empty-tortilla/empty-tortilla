import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const ITEMS = `
  <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="carol" label="Carol"></empty-tortilla-listbox-option>
`;

const all = (page: import('@playwright/test').Page, name: string, form = 'f') =>
  page.evaluate(([n, f]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n), [
    name,
    form,
  ] as const);

const moveBob = async (page: import('@playwright/test').Page) => {
  await page
    .locator('[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]')
    .filter({ hasText: 'Bob' })
    .click();
  await page.locator('[data-part="move-to-target"]').click();
};

test.describe('empty-tortilla-transfer — form integration', () => {
  test('submits one entry per target item, under a name set as a property', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-transfer id="t" value="alice">${ITEMS}</empty-tortilla-transfer></form>`,
    );
    await page.locator('#t').evaluate((el: any) => (el.name = 'team'));
    await expect.poll(() => all(page, 'team')).toEqual(['alice']);
    await moveBob(page);
    await expect.poll(() => all(page, 'team')).toEqual(['alice', 'bob']);
  });

  test('form="id", <fieldset disabled> and reset work as on a native control', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><fieldset id="fs"><empty-tortilla-transfer form="other" name="team" value="carol">${ITEMS}</empty-tortilla-transfer></fieldset></form>`,
    );
    expect(await all(page, 'team', 'other')).toEqual(['carol']);
    expect(await all(page, 'team', 'f')).toEqual([]);
    await moveBob(page);
    // In the order the items arrived.
    await expect.poll(() => all(page, 'team', 'other')).toEqual(['carol', 'bob']);
    const seen = await page.evaluate(() => {
      const out: unknown[] = [];
      document
        .querySelector('empty-tortilla-transfer')!
        .addEventListener('emptyTortillaTransferChange', (e) =>
          out.push((e as CustomEvent).detail),
        );
      (document.getElementById('other') as HTMLFormElement).reset();
      return out;
    });
    expect(seen).toEqual([['carol']]);
    await page.evaluate(
      () => ((document.getElementById('fs') as HTMLFieldSetElement).disabled = true),
    );
    await expect.poll(() => all(page, 'team', 'other')).toEqual([]);
    await expect(page.locator('[data-part="move-to-target"]')).toBeDisabled();
  });

  test('a prevented Change leaves the item in its pane', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-transfer name="team">${ITEMS}</empty-tortilla-transfer></form>`,
    );
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-transfer')!
        .addEventListener('emptyTortillaTransferChange', (e) => e.preventDefault()),
    );
    await moveBob(page);
    await expect(
      page.locator(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveCount(0);
    expect(await all(page, 'team')).toEqual([]);
  });

  test('required: an empty target pane is invalid with its own message', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-transfer id="t" name="team" required required-message="Choisissez">${ITEMS}</empty-tortilla-transfer></form>`,
    );
    const state = await page
      .locator('#t')
      .evaluate((el: any) => [el.checkValidity(), el.validity.valueMissing, el.validationMessage]);
    expect(state).toEqual([false, true, 'Choisissez']);
    await moveBob(page);
    await expect
      .poll(() => page.locator('#t').evaluate((el: any) => el.checkValidity()))
      .toBe(true);
  });

  test('a host aria-label names the whole control as a group', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-transfer aria-label="Team">${ITEMS}</empty-tortilla-transfer>`,
    );
    await expect(page.getByRole('group', { name: 'Team' })).toBeVisible();
  });
});
