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

test.describe('empty-tortilla-knob — form integration', () => {
  test('a name set as a property submits the value', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-knob id="k" value="40" label="Gain"></empty-tortilla-knob>'),
    );
    await page.locator('#k').evaluate((el: any) => (el.name = 'gain'));
    await expect.poll(() => fd(page, 'gain')).toEqual(['40']);
    expect(await page.locator('#k').getAttribute('name')).toBeNull();
  });

  test('form="id" submits to that form, not the enclosing one', async ({ page }) => {
    await setContent(
      page,
      `<form id="other"></form>
       <form id="f"><empty-tortilla-knob form="other" name="k" value="7" label="K"></empty-tortilla-knob></form>`,
    );
    expect(await fd(page, 'k', 'other')).toEqual(['7']);
    expect(await fd(page, 'k', 'f')).toEqual([]);
  });

  test('disabled, or in a disabled fieldset, submits nothing', async ({ page }) => {
    await setContent(
      page,
      withinForm(`
        <empty-tortilla-knob name="a" value="5" disabled label="A"></empty-tortilla-knob>
        <fieldset disabled><empty-tortilla-knob name="b" value="5" label="B"></empty-tortilla-knob></fieldset>`),
    );
    expect(await fd(page, 'a')).toEqual([]);
    expect(await fd(page, 'b')).toEqual([]);
  });

  test('reset returns to the authored value without default-value, and reports it once', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-knob id="k" name="v" value="40" label="V"></empty-tortilla-knob>',
      ),
    );
    await page.evaluate(() => {
      (window as any).__changes = [];
      document
        .getElementById('k')!
        .addEventListener('emptyTortillaKnobChange', (e) =>
          (window as any).__changes.push((e as CustomEvent).detail),
        );
    });
    const dial = page.getByRole('slider', { name: 'V' });
    await dial.focus();
    await page.keyboard.press('ArrowUp');
    expect(await fd(page, 'v')).toEqual(['41']);
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    await expect(dial).toHaveAttribute('aria-valuenow', '40');
    expect(await fd(page, 'v')).toEqual(['40']);
    expect(await page.locator('#k').evaluate((el: any) => el.value)).toBe(40);
    // A second reset changes nothing and says nothing.
    await page.evaluate(() => document.querySelector<HTMLFormElement>('#f')!.reset());
    expect(await page.evaluate(() => (window as any).__changes)).toEqual([41, 40]);
  });

  test('a prevented Change puts the value back; the events carry the bare value', async ({
    page,
  }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-knob id="k" name="k" value="50" label="K"></empty-tortilla-knob>',
      ),
    );
    await page.evaluate(() => {
      const w = window as any;
      w.__seen = [];
      const k = document.getElementById('k')!;
      k.addEventListener('emptyTortillaKnobInput', (e) =>
        w.__seen.push(['input', (e as CustomEvent).detail]),
      );
      k.addEventListener('emptyTortillaKnobChange', (e) => {
        w.__seen.push(['change', (e as CustomEvent).detail]);
        e.preventDefault();
      });
    });
    const dial = page.getByRole('slider', { name: 'K' });
    await dial.focus();
    await page.keyboard.press('ArrowUp');
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([
      ['input', 51],
      ['change', 51],
    ]);
    await expect(dial).toHaveAttribute('aria-valuenow', '50');
    expect(await fd(page, 'k')).toEqual(['50']);
  });

  test('the same value written back re-syncs the dial', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-knob id="k" name="k" value="30" label="K"></empty-tortilla-knob>',
      ),
    );
    await page
      .locator('#k')
      .evaluate((el: any) =>
        el.addEventListener('emptyTortillaKnobChange', () => queueMicrotask(() => (el.value = 30))),
      );
    const dial = page.getByRole('slider', { name: 'K' });
    await dial.focus();
    await page.keyboard.press('End');
    await expect(dial).toHaveAttribute('aria-valuenow', '30');
    expect(await fd(page, 'k')).toEqual(['30']);
  });

  test('value="" reads as min and submits a number', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-knob name="k" value="" min="5" label="K"></empty-tortilla-knob>'),
    );
    const dial = page.getByRole('slider', { name: 'K' });
    await expect(dial).toHaveAttribute('aria-valuenow', '5');
    await dial.focus();
    await page.keyboard.press('ArrowUp');
    await expect(dial).toHaveAttribute('aria-valuenow', '6');
    expect(await fd(page, 'k')).toEqual(['6']);
  });

  test('min, max and step that change later re-apply the value', async ({ page }) => {
    await setContent(
      page,
      withinForm(
        '<empty-tortilla-knob id="p" name="p" value="500" label="Price"></empty-tortilla-knob>',
      ),
    );
    const dial = page.getByRole('slider', { name: 'Price' });
    await expect(dial).toHaveAttribute('aria-valuenow', '100');
    await page.locator('#p').evaluate((el: any) => (el.max = 1000));
    await expect(dial).toHaveAttribute('aria-valuenow', '500');
    expect(await fd(page, 'p')).toEqual(['500']);
  });

  test('no event fires at load', async ({ page }) => {
    await setContent(page, '<div id="host"></div>');
    const count = await page.evaluate(async () => {
      let n = 0;
      document.addEventListener('emptyTortillaKnobChange', () => n++);
      document.addEventListener('emptyTortillaKnobInput', () => n++);
      document.getElementById('host')!.innerHTML =
        '<empty-tortilla-knob default-value="30" label="K"></empty-tortilla-knob>';
      await customElements.whenDefined('empty-tortilla-knob');
      // negative check: no event in the first 100 ms after load
      await new Promise((r) => setTimeout(r, 100));
      return n;
    });
    expect(count).toBe(0);
  });

  test('the host has the validity API; the inner dial is the anchor', async ({ page }) => {
    await setContent(
      page,
      withinForm('<empty-tortilla-knob id="k" name="k" value="3" label="K"></empty-tortilla-knob>'),
    );
    const v = await page.locator('#k').evaluate((el: any) => {
      el.setCustomValidity('Too loud');
      return { valid: el.checkValidity(), message: el.validationMessage };
    });
    expect(v).toEqual({ valid: false, message: 'Too loud' });
    await page.locator('button[type="submit"]').click();
    await expect(page.getByRole('slider', { name: 'K' })).toBeFocused();
  });

  test('a host aria-label names the dial; a <label for> names and focuses it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-knob id="a" aria-label="Pan"></empty-tortilla-knob>
       <label for="ext">Treble</label><empty-tortilla-knob id="ext"></empty-tortilla-knob>`,
    );
    await expect(page.getByRole('slider', { name: 'Pan' })).toBeAttached();
    expect(await page.locator('#a').getAttribute('aria-label')).toBeNull();
    await page.getByText('Treble').click();
    await expect(page.getByRole('slider', { name: 'Treble' })).toBeFocused();
  });

  test('required puts no aria-required on the dial; the output is not live by default', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-knob id="a" required show-output label="A"></empty-tortilla-knob>
       <empty-tortilla-knob id="b" show-output output-live="polite" label="B"></empty-tortilla-knob>`,
    );
    await expect(page.getByRole('slider', { name: 'A' })).not.toHaveAttribute(
      'aria-required',
      /.*/,
    );
    await expect(page.locator('#a output')).toHaveAttribute('aria-live', 'off');
    await expect(page.locator('#b output')).toHaveAttribute('aria-live', 'polite');
  });
});
