import { test, expect, type Page } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

/** The host submits the signature: name as a property, form="id", reset, validity. */
const URL_A = 'data:image/png;base64,AAAA';
const FORM = (attrs = '') => `
  <form id="f">
    <empty-tortilla-signature-pad id="pad" label="Sign here" ${attrs}></empty-tortilla-signature-pad>
  </form>`;

const stroke = async (page: Page) => {
  const box = (await page.locator('[data-part="canvas"]').boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 60, { steps: 6 });
  await page.mouse.up();
};

const all = (page: Page, form: string, name: string) =>
  page.evaluate(
    ([f, n]) => new FormData(document.querySelector<HTMLFormElement>(f)!).getAll(n) as string[],
    [form, name],
  );

test.describe('empty-tortilla-signature-pad — form integration', () => {
  test('a name set as a property submits the signature', async ({ page }) => {
    await setContent(page, FORM(`value="${URL_A}"`));
    await page.locator('#pad').evaluate((el: any) => (el.name = 'sig'));
    await expect.poll(() => all(page, '#f', 'sig')).toEqual([URL_A]);
  });

  test('form="id" submits with that form, not the ancestor', async ({ page }) => {
    await setContent(page, `<form id="g"></form>${FORM(`name="sig" form="g" value="${URL_A}"`)}`);
    await expect.poll(() => all(page, '#g', 'sig')).toEqual([URL_A]);
    expect(await all(page, '#f', 'sig')).toEqual([]);
  });

  test('a form reset returns to the authored value and fires Change once', async ({ page }) => {
    await setContent(page, FORM(`name="sig" value="${URL_A}"`));
    const changes: string[] = [];
    await page.exposeFunction('logChange', (v: string) => changes.push(v));
    await page.evaluate(() =>
      document
        .querySelector('#pad')!
        .addEventListener('emptyTortillaSignaturePadChange', (e) =>
          (window as any).logChange((e as CustomEvent<string>).detail.slice(0, 22)),
        ),
    );
    await stroke(page);
    await expect.poll(() => changes.length).toBe(1);
    await page.evaluate(() => (document.querySelector('#f') as HTMLFormElement).reset());
    await expect.poll(() => all(page, '#f', 'sig')).toEqual([URL_A]);
    expect(changes).toEqual(['data:image/png;base64,', URL_A.slice(0, 22)]);
  });

  test('a prevented Change takes the stroke back', async ({ page }) => {
    await setContent(page, FORM('name="sig"'));
    await page.evaluate(() =>
      document
        .querySelector('#pad')!
        .addEventListener('emptyTortillaSignaturePadChange', (e) => e.preventDefault()),
    );
    await stroke(page);
    // negative check: a prevented change submits nothing
    await page.waitForTimeout(50);
    expect(await all(page, '#f', 'sig')).toEqual([]);
    await expect(
      page.locator('[data-empty-tortilla-component-name="signature-pad"]'),
    ).toHaveAttribute('data-state', 'empty');
  });

  test('read-only + required is never invalid; required raises valueMissing', async ({ page }) => {
    await setContent(page, FORM('name="sig" required required-message="Sign first"'));
    const state = () =>
      page.locator('#pad').evaluate((el: any) => ({
        missing: el.validity.valueMissing,
        message: el.validationMessage,
      }));
    expect(await state()).toEqual({ missing: true, message: 'Sign first' });
    await page.locator('#pad').evaluate((el: any) => (el.readonly = true));
    await expect.poll(state).toEqual({ missing: false, message: '' });
  });

  test('a tainted canvas drops the restored image and still exports the strokes', async ({
    page,
  }) => {
    await setContent(page, FORM('name="sig"'));
    const errors: string[] = [];
    await page.exposeFunction('logError', (r: string) => errors.push(r));
    await page.evaluate(() => {
      const pad = document.querySelector('#pad')!;
      pad.addEventListener('emptyTortillaSignaturePadError', (e) =>
        (window as any).logError((e as CustomEvent).detail.reason),
      );
      // Stand in for a cross-origin bitmap: the first read throws as a tainted canvas does.
      const canvas = pad.querySelector('canvas')!;
      const real = canvas.toDataURL.bind(canvas);
      let first = true;
      canvas.toDataURL = ((...args: [string?, number?]) => {
        if (first) {
          first = false;
          throw new DOMException('Tainted canvases may not be exported.', 'SecurityError');
        }
        return real(...args);
      }) as typeof canvas.toDataURL;
    });
    await stroke(page);
    await expect.poll(() => errors).toEqual(['tainted']);
    const [v] = await all(page, '#f', 'sig');
    expect(String(v).slice(0, 22)).toBe('data:image/png;base64,');
  });

  test('a <label for="host-id"> click focuses the canvas', async ({ page }) => {
    await setContent(
      page,
      `<label for="pad2">Sign</label><empty-tortilla-signature-pad id="pad2"></empty-tortilla-signature-pad>`,
    );
    await page.locator('label[for="pad2"]').click();
    await expect(page.locator('#pad2 [data-part="canvas"]')).toBeFocused();
  });
});
