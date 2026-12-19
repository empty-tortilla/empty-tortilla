import type { Page } from '@playwright/test';
import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/**
 * `native` and `multiple` written after load: the control changes between the native
 * `<select>` and the custom trigger and list, and the slotted `<option>`s go with it, in
 * order, with the selection kept.
 */
const SELECT = (attrs = '') => `
  <empty-tortilla-select id="s" label="Country" placeholder="Select a country" ${attrs}>
    <option value="us">United States</option>
    <option value="gb">United Kingdom</option>
    <optgroup label="Mainland">
      <option value="fr">France</option>
      <option value="de" disabled>Germany</option>
    </optgroup>
  </empty-tortilla-select>
`;

const setProp = (page: Page, name: string, value: unknown) =>
  page.evaluate(
    ([n, v]) => {
      (document.querySelector('#s') as unknown as Record<string, unknown>)[n as string] = v;
    },
    [name, value],
  );

/** The native `<select>`'s options as the user meets them: text, in order, the placeholder first. */
const nativeOptions = (page: Page) =>
  page
    .locator('#s select option')
    .evaluateAll((els) => els.map((o) => (o as HTMLOptionElement).text.trim()));

const openCustom = async (page: Page) => {
  await page.locator('#s [data-part="trigger-button"]').click();
  await expect(page.locator('#s [role="option"]').first()).toBeVisible();
};

const customOptions = (page: Page) =>
  page.locator('#s [role="option"]').evaluateAll((els) => els.map((o) => o.textContent?.trim()));

const ALL = ['United States', 'United Kingdom', 'France', 'Germany'];

test.describe('empty-tortilla-select: the control switched after load', () => {
  test('native to custom: the list holds the options, not the placeholder', async ({ page }) => {
    await setContent(page, SELECT());
    expect(await nativeOptions(page)).toEqual(['Select a country', ...ALL]);

    await setProp(page, 'native', false);
    await expect(page.locator('#s [data-part="trigger-button"]')).toBeVisible();
    await expect(page.locator('#s select')).toHaveCount(0);
    await expect(page.locator('#s [data-part="trigger-label"]')).toHaveText('Select a country');

    await openCustom(page);
    expect(await customOptions(page)).toEqual(ALL);
    await expect(page.locator('#s [role="option"][aria-disabled="true"]')).toHaveText(['Germany']);
    await expect(page.locator('#s [data-part="group-label"]')).toHaveText(['Mainland']);
  });

  test('custom to native: the select holds every option, groups included', async ({ page }) => {
    await setContent(page, SELECT('native="false"'));
    await openCustom(page);
    expect(await customOptions(page)).toEqual(ALL);
    await page.keyboard.press('Escape');

    await setProp(page, 'native', true);
    await expect(page.locator('#s select')).toBeVisible();
    await expect(page.locator('#s [data-part="trigger-button"]')).toHaveCount(0);
    expect(await nativeOptions(page)).toEqual(['Select a country', ...ALL]);
    await expect(page.locator('#s select optgroup')).toHaveAttribute('label', 'Mainland');
    await expect(page.locator('#s select optgroup option')).toHaveCount(2);
    // One placeholder, the component's own, and it stands in while nothing is picked.
    await expect(page.locator('#s select option[value=""]')).toHaveCount(1);
    await expect(page.locator('#s select')).toHaveValue('');
  });

  test('there and back, twice: the options stay, once each, in order', async ({ page }) => {
    await setContent(page, SELECT());
    for (let round = 0; round < 2; round++) {
      await setProp(page, 'native', false);
      await openCustom(page);
      expect(await customOptions(page)).toEqual(ALL);
      await page.keyboard.press('Escape');

      await setProp(page, 'native', true);
      await expect(page.locator('#s select')).toBeVisible();
      expect(await nativeOptions(page)).toEqual(['Select a country', ...ALL]);
    }
    // The page's own options were never copied: one of each in the document.
    await expect(page.locator('#s option')).toHaveCount(ALL.length + 1);
  });

  test('the selection crosses the switch, both ways', async ({ page }) => {
    await setContent(page, SELECT());
    await page.locator('#s select').selectOption('gb');
    await expect(page.locator('#s')).toHaveJSProperty('value', 'gb');

    await setProp(page, 'native', false);
    await expect(page.locator('#s [data-part="trigger-label"]')).toHaveText('United Kingdom');
    await openCustom(page);
    await expect(page.locator('#s [role="option"][aria-selected="true"]')).toHaveText([
      'United Kingdom',
    ]);
    await page.locator('#s [role="option"]', { hasText: 'France' }).click();
    await expect(page.locator('#s')).toHaveJSProperty('value', 'fr');

    await setProp(page, 'native', true);
    await expect(page.locator('#s select')).toHaveValue('fr');
    // And the native control still works: a pick is the value.
    await page.locator('#s select').selectOption('us');
    await expect(page.locator('#s')).toHaveJSProperty('value', 'us');
  });

  test('an option added after a switch joins the control that is shown', async ({ page }) => {
    await setContent(page, SELECT());
    const add = (value: string, text: string) =>
      page.evaluate(
        ([v, t]) => {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = t;
          document.querySelector('#s')!.appendChild(o);
        },
        [value, text],
      );

    await setProp(page, 'native', false);
    await expect(page.locator('#s [data-part="trigger-button"]')).toBeVisible();
    await add('es', 'Spain');
    await openCustom(page);
    await expect.poll(() => customOptions(page)).toEqual([...ALL, 'Spain']);
    await page.keyboard.press('Escape');

    await setProp(page, 'native', true);
    await expect(page.locator('#s select')).toBeVisible();
    await add('it', 'Italy');
    await expect
      .poll(() => nativeOptions(page))
      .toEqual(['Select a country', ...ALL, 'Spain', 'Italy']);
    await page.locator('#s select').selectOption('it');
    await expect(page.locator('#s')).toHaveJSProperty('value', 'it');
  });

  test('`multiple` switched on and off moves the options the same way', async ({ page }) => {
    await setContent(page, SELECT());
    await setProp(page, 'multiple', true);
    await openCustom(page);
    expect(await customOptions(page)).toEqual(ALL);
    await page.keyboard.press('Escape');

    await setProp(page, 'multiple', false);
    await expect(page.locator('#s select')).toBeVisible();
    expect(await nativeOptions(page)).toEqual(['Select a country', ...ALL]);
  });

  test('the form value follows the control across the switch', async ({ page }) => {
    await setContent(page, `<form id="f">${SELECT('name="country" value="gb"')}</form>`);
    const formValue = () =>
      page.evaluate(() =>
        new FormData(document.querySelector('#f') as HTMLFormElement).get('country'),
      );
    expect(await formValue()).toBe('gb');
    await setProp(page, 'native', false);
    await expect(page.locator('#s [data-part="trigger-label"]')).toHaveText('United Kingdom');
    expect(await formValue()).toBe('gb');
    await setProp(page, 'native', true);
    await expect(page.locator('#s select')).toHaveValue('gb');
    expect(await formValue()).toBe('gb');
  });
});
