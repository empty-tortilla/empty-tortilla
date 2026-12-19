import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/** The host submits the rect: name as a property, form="id", reset, validity. */
const SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#9cf"/></svg>',
  );
const CROPPER = (attrs = '') =>
  `<style>[data-part="image"] { width: 400px; }</style>
   <form id="f"><empty-tortilla-image-cropper id="ic" src="${SRC}" alt="Sample" ${attrs}></empty-tortilla-image-cropper></form>`;
const all = (page: Page, form: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.querySelector<HTMLFormElement>(f)!).getAll(n) as string[],
    [form, name],
  );
const RECT = '{"x":10,"y":20,"width":100,"height":50}';

test.describe('empty-tortilla-image-cropper — form integration', () => {
  test('a name set as a property submits the rect as JSON', async ({ page }) => {
    await setContent(page, CROPPER('value="10,20,100,50"'));
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    await page.locator('#ic').evaluate((el: any) => (el.name = 'crop'));
    await expect.poll(() => all(page, '#f', 'crop')).toEqual([RECT]);
  });

  test('form="id" submits with that form, not the ancestor', async ({ page }) => {
    await setContent(
      page,
      `<form id="g"></form>${CROPPER('name="crop" form="g" value="10,20,100,50"')}`,
    );
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    await expect.poll(() => all(page, '#g', 'crop')).toEqual([RECT]);
    expect(await all(page, '#f', 'crop')).toEqual([]);
  });

  test('a key press writes value; a form reset returns to the authored rect, firing once', async ({
    page,
  }) => {
    await setContent(page, CROPPER('name="crop" value="10,20,100,50" keyboard-step="10"'));
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    const changes: unknown[] = [];
    await page.exposeFunction('logChange', (v: unknown) => changes.push(v));
    await page.evaluate(() =>
      document
        .querySelector('#ic')!
        .addEventListener('emptyTortillaImageCropperChange', (e) =>
          (window as any).logChange((e as CustomEvent).detail),
        ),
    );
    await page.locator('[data-part="crop"]').focus();
    await page.keyboard.press('ArrowRight');
    expect(await page.locator('#ic').evaluate((el: any) => el.value)).toEqual({
      x: 20,
      y: 20,
      width: 100,
      height: 50,
    });
    await page.evaluate(() => (document.querySelector('#f') as HTMLFormElement).reset());
    await expect.poll(() => all(page, '#f', 'crop')).toEqual([RECT]);
    expect(changes).toHaveLength(2);
  });

  test('a prevented Change puts the box back', async ({ page }) => {
    await setContent(page, CROPPER('name="crop" value="10,20,100,50" keyboard-step="10"'));
    await expect(page.locator('[data-part="crop"]')).toBeVisible();
    await page.evaluate(() =>
      document
        .querySelector('#ic')!
        .addEventListener('emptyTortillaImageCropperChange', (e) => e.preventDefault()),
    );
    await page.locator('[data-part="crop"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => all(page, '#f', 'crop')).toEqual([RECT]);
  });

  test('required with no image is valueMissing; read-only is never invalid', async ({ page }) => {
    await setContent(
      page,
      `<form id="f"><empty-tortilla-image-cropper id="ic" name="crop" required required-message="Add a photo"></empty-tortilla-image-cropper></form>`,
    );
    const state = () =>
      page.locator('#ic').evaluate((el: any) => ({
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      }));
    await expect.poll(state).toEqual({ missing: true, message: 'Add a photo' });
    await page.locator('#ic').evaluate((el: any) => (el.readonly = true));
    await expect.poll(state).toEqual({ missing: false, message: '' });
  });

  test('a <label for="host-id"> click focuses the crop box', async ({ page }) => {
    await setContent(
      page,
      `<label for="ic2">Avatar</label><empty-tortilla-image-cropper id="ic2" src="${SRC}" alt="x"></empty-tortilla-image-cropper>`,
    );
    await expect(page.locator('#ic2 [data-part="crop"]')).toBeVisible();
    await page.locator('label[for="ic2"]').click();
    await expect(page.locator('#ic2 [data-part="crop"]')).toBeFocused();
  });
});
