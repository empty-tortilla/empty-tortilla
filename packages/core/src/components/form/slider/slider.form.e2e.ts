import { test, expect } from '../../../e2e-fixtures';
import { setContent } from '../../../e2e-utils';

const withinForm = (body: string) => `
  <form id="f">
    ${body}
    <button type="submit">submit</button>
  </form>
`;

test.describe('empty-tortilla-slider — form integration', () => {
  test('current value appears in FormData', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-slider name="vol" value="42" min="0" max="100" label="Volume"></empty-tortilla-slider>',
      ),
    );
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('vol');
    });
    expect(formValue).toBe('42');
  });

  test('form.reset() returns to defaultValue', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-slider name="vol" default-value="30" min="0" max="100" label="Volume"></empty-tortilla-slider>',
      ),
    );
    await page.locator('input[type="range"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    const formValue = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.get('vol');
    });
    expect(formValue).toBe('30');
  });

  test('range mode submits both ends under the same name', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-slider name="price" range value="20,80" min="0" max="100" label="Price"></empty-tortilla-slider>',
      ),
    );
    const values = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.getAll('price');
    });
    expect(values).toEqual(['20', '80']);
    await page.locator('[data-part="input"][data-thumb="end"]').focus();
    await page.keyboard.press('ArrowRight');
    const moved = await page.evaluate(() => {
      const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
      return fd.getAll('price');
    });
    expect(moved).toEqual(['20', '81']);
  });
  test('B10: single mode is one entry, clamped and without float drift; a soft-disabled slider submits nothing', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-slider name="vol" value="10" label="Volume"></empty-tortilla-slider>
        <empty-tortilla-slider name="over" value="150" max="100" label="Over"></empty-tortilla-slider>
        <empty-tortilla-slider name="mix" min="0" max="1" step="0.1" value="0" label="Mix"></empty-tortilla-slider>
        <empty-tortilla-slider name="d" value="5" disabled focusable-when-disabled label="Off"></empty-tortilla-slider>`),
    );
    const all = () =>
      page.evaluate(() => {
        const fd = new FormData(document.querySelector<HTMLFormElement>('#f')!);
        return {
          vol: fd.getAll('vol'),
          over: fd.getAll('over'),
          mix: fd.getAll('mix'),
          d: fd.getAll('d'),
        };
      });
    await page.getByRole('slider', { name: 'Volume' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('slider', { name: 'Mix' }).focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    expect(await all()).toEqual({ vol: ['11'], over: ['100'], mix: ['0.3'], d: [] });
  });

  const fd = (page: import('@playwright/test').Page, name: string, id = 'f') =>
    page.evaluate(
      ([f, n]) => new FormData(document.getElementById(f) as HTMLFormElement).getAll(n),
      [id, name],
    );

  test('a name set as a property submits, single and range', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-slider id="a" value="40" label="A"></empty-tortilla-slider>
        <empty-tortilla-slider id="b" range value="10,90" label="B"></empty-tortilla-slider>`),
    );
    await page.evaluate(() => {
      (document.getElementById('a') as any).name = 'vol';
      (document.getElementById('b') as any).name = 'price';
    });
    await expect.poll(() => fd(page, 'vol')).toEqual(['40']);
    await expect.poll(() => fd(page, 'price')).toEqual(['10', '90']);
    // The inner range inputs are neither named nor owned by the form.
    const inner = await page
      .locator('#b input[type="range"]')
      .evaluateAll((els) => els.map((i) => [i.getAttribute('name'), (i as HTMLInputElement).form]));
    expect(inner).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  test('an off-step value is shown, announced and submitted on the step', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-slider name="s" min="0" max="100" step="10" value="33" label="S"></empty-tortilla-slider>
        <empty-tortilla-slider name="top" min="0" max="95" step="10" value="95" label="Top"></empty-tortilla-slider>`),
    );
    const s = page.getByRole('slider', { name: 'S' });
    await expect(s).toHaveValue('30');
    await expect(s).toHaveAttribute('aria-valuenow', '30');
    expect(await fd(page, 's')).toEqual(['30']);
    await s.focus();
    await page.keyboard.press('ArrowRight');
    await expect(s).toHaveAttribute('aria-valuenow', '40');
    expect(await fd(page, 's')).toEqual(['40']);
    // An off-grid max stops at the last step below it, as the native input does.
    const top = page.getByRole('slider', { name: 'Top' });
    await expect(top).toHaveValue('90');
    await top.focus();
    await page.keyboard.press('End');
    await expect(top).toHaveAttribute('aria-valuenow', '90');
    expect(await fd(page, 'top')).toEqual(['90']);
  });

  test('min, max and step that change later re-apply the value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-slider id="p" name="p" value="500" label="Price"></empty-tortilla-slider>',
      ),
    );
    const p = page.getByRole('slider', { name: 'Price' });
    await expect(p).toHaveAttribute('aria-valuenow', '100');
    await page.locator('#p').evaluate((el: any) => (el.max = 1000));
    await expect(p).toHaveAttribute('aria-valuenow', '500');
    expect(await fd(page, 'p')).toEqual(['500']);
    await page.locator('#p').evaluate((el: any) => (el.step = 300));
    await expect(p).toHaveAttribute('aria-valuenow', '600');
  });

  test('reset returns to the authored value without default-value', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-slider name="v" value="30" label="V"></empty-tortilla-slider>'),
    );
    await page.getByRole('slider', { name: 'V' }).focus();
    await page.keyboard.press('ArrowRight');
    expect(await fd(page, 'v')).toEqual(['31']);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(page.getByRole('slider', { name: 'V' })).toHaveAttribute('aria-valuenow', '30');
    expect(await fd(page, 'v')).toEqual(['30']);
  });

  test('form="id" submits both ends to that form', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-slider form="other" name="r" range value="2,8" max="10" label="R"></empty-tortilla-slider></form>`,
    );
    expect(await fd(page, 'r', 'other')).toEqual(['2', '8']);
    expect(await fd(page, 'r', 'f')).toEqual([]);
  });

  test('a prevented Change puts the value back; events carry the bare value', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-slider id="one" name="one" value="50" label="One"></empty-tortilla-slider>
        <empty-tortilla-slider id="two" name="two" range value="20,80" label="Two"></empty-tortilla-slider>`),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__details = [];
      for (const id of ['one', 'two']) {
        document.getElementById(id)!.addEventListener('emptyTortillaSliderChange', (e) => {
          w.__details.push((e as CustomEvent).detail);
          e.preventDefault();
        });
      }
    });
    await page.getByRole('slider', { name: 'One' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('slider', { name: 'Two maximum' }).focus();
    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(() => (window as any).__details)).toEqual([51, [20, 79]]);
    await expect(page.getByRole('slider', { name: 'One' })).toHaveAttribute('aria-valuenow', '50');
    await expect(page.getByRole('slider', { name: 'One' })).toHaveValue('50');
    await expect(page.getByRole('slider', { name: 'Two maximum' })).toHaveValue('80');
    expect(await fd(page, 'one')).toEqual(['50']);
    expect(await fd(page, 'two')).toEqual(['20', '80']);
  });

  test('the same value written back re-syncs the thumb', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-slider id="s" name="s" value="50" label="S"></empty-tortilla-slider>',
      ),
    );
    // A binding that rejects: it writes its own value back after the slider changed itself.
    await page
      .locator('#s')
      .evaluate((el: any) =>
        el.addEventListener('emptyTortillaSliderInput', () =>
          queueMicrotask(() => (el.value = 50)),
        ),
      );
    await page.getByRole('slider', { name: 'S' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('slider', { name: 'S' })).toHaveValue('50');
    expect(await fd(page, 's')).toEqual(['50']);
  });

  test('the output is not a live region by default; outputLive makes it one', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-slider id="a" show-output label="A"></empty-tortilla-slider>
       <empty-tortilla-slider id="b" show-output output-live="polite" label="B"></empty-tortilla-slider>`,
    );
    await expect(page.locator('#a output')).toHaveAttribute('aria-live', 'off');
    await expect(page.locator('#b output')).toHaveAttribute('aria-live', 'polite');
  });

  test('a <label for> pointing at the host names the slider and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<label for="ext">Brightness</label><empty-tortilla-slider id="ext"></empty-tortilla-slider>`,
    );
    await expect(page.getByRole('slider', { name: 'Brightness' })).toBeVisible();
    await page.getByText('Brightness').click();
    await expect(page.getByRole('slider', { name: 'Brightness' })).toBeFocused();
  });
});
